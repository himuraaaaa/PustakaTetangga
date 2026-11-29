package auth

import (
	"context"
	"errors"
	"net/mail"
	"strings"
	"time"

	"github.com/golang-jwt/jwt/v5"
	"github.com/pustakatetangga/backend/internal/domain"
	"github.com/pustakatetangga/backend/internal/validation"
	"golang.org/x/crypto/bcrypt"
)

type authStore interface {
	FindUserByEmail(context.Context, string) (domain.User, string, error)
	GetUser(context.Context, string) (domain.User, error)
	CreateUser(context.Context, string, string, string, string, string) (domain.User, error)
}

type AuthService struct {
	store  authStore
	secret []byte
	ttl    time.Duration
}

type accessClaims struct {
	Role string `json:"role"`
	jwt.RegisteredClaims
}

func NewAuth(store authStore, secret string, ttl time.Duration) *AuthService {
	return &AuthService{store: store, secret: []byte(secret), ttl: ttl}
}

type AuthResult struct {
	User        domain.User `json:"user"`
	AccessToken string      `json:"access_token"`
	TokenType   string      `json:"token_type"`
	ExpiresIn   int64       `json:"expires_in"`
}

func (s *AuthService) Register(ctx context.Context, name, email, password, city string) (AuthResult, error) {
	name = strings.TrimSpace(name)
	email = strings.ToLower(strings.TrimSpace(email))
	city = strings.TrimSpace(city)
	address, emailErr := mail.ParseAddress(email)
	if len(name) < 2 || len(name) > 120 || emailErr != nil || address.Address != email || len(email) > 255 {
		return AuthResult{}, domain.ErrInvalid
	}
	if len(password) < 8 || len(password) > 72 {
		return AuthResult{}, domain.ErrInvalid
	}
	hash, err := bcrypt.GenerateFromPassword([]byte(password), bcrypt.DefaultCost)
	if err != nil {
		return AuthResult{}, err
	}
	user, err := s.store.CreateUser(ctx, name, email, string(hash), city, string(domain.RoleMember))
	if err != nil {
		if errors.Is(err, domain.ErrConflict) {
			return AuthResult{}, domain.ErrDuplicateEmail
		}
		return AuthResult{}, err
	}
	return s.issue(user)
}

func (s *AuthService) Login(ctx context.Context, email, password string) (AuthResult, error) {
	user, hash, err := s.store.FindUserByEmail(ctx, strings.ToLower(strings.TrimSpace(email)))
	if errors.Is(err, domain.ErrNotFound) {
		return AuthResult{}, domain.ErrUnauthorized
	}
	if err != nil {
		return AuthResult{}, err
	}
	if bcrypt.CompareHashAndPassword([]byte(hash), []byte(password)) != nil {
		return AuthResult{}, domain.ErrUnauthorized
	}
	return s.issue(user)
}

func (s *AuthService) Me(ctx context.Context, userID string) (domain.User, error) {
	return s.store.GetUser(ctx, userID)
}

func (s *AuthService) PublicProfile(ctx context.Context, userID string) (domain.PublicProfile, error) {
	if !validation.ValidID(userID) {
		return domain.PublicProfile{}, domain.ErrInvalid
	}
	user, err := s.store.GetUser(ctx, userID)
	if err != nil {
		return domain.PublicProfile{}, err
	}
	return domain.PublicProfile{
		ID: user.ID, Name: user.Name, City: user.City,
		ReputationScore: user.ReputationScore, CreatedAt: user.CreatedAt,
	}, nil
}

func (s *AuthService) issue(user domain.User) (AuthResult, error) {
	expires := time.Now().Add(s.ttl)
	claims := accessClaims{
		Role: string(user.Role),
		RegisteredClaims: jwt.RegisteredClaims{
			Subject:   user.ID,
			IssuedAt:  jwt.NewNumericDate(time.Now()),
			ExpiresAt: jwt.NewNumericDate(expires),
		},
	}
	token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
	value, err := token.SignedString(s.secret)
	if err != nil {
		return AuthResult{}, err
	}
	return AuthResult{User: user, AccessToken: value, TokenType: "Bearer", ExpiresIn: int64(s.ttl.Seconds())}, nil
}
