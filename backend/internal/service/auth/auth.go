package auth

import (
	"context"
	"fmt"
	"net/mail"
	"strings"
	"time"

	"github.com/golang-jwt/jwt/v5"
	"github.com/pustakatetangga/backend/internal/domain"
	"github.com/pustakatetangga/backend/internal/validation"
)

type authStore interface {
	GetUser(context.Context, string) (domain.User, error)
	UpsertFirebaseUser(context.Context, string, string, string, string) (domain.User, error)
	UpdateUserCity(context.Context, string, string) (domain.User, error)
}

type FirebaseIdentity struct {
	UID           string
	Email         string
	EmailVerified bool
}

type FirebaseTokenVerifier interface {
	Verify(context.Context, string) (FirebaseIdentity, error)
}

type AuthService struct {
	store          authStore
	secret         []byte
	ttl            time.Duration
	firebaseTokens FirebaseTokenVerifier
}

type accessClaims struct {
	Role string `json:"role"`
	jwt.RegisteredClaims
}

func NewAuth(store authStore, secret string, ttl time.Duration, firebaseTokens FirebaseTokenVerifier) *AuthService {
	return &AuthService{store: store, secret: []byte(secret), ttl: ttl, firebaseTokens: firebaseTokens}
}

type AuthResult struct {
	User        domain.User `json:"user"`
	AccessToken string      `json:"access_token"`
	TokenType   string      `json:"token_type"`
	ExpiresIn   int64       `json:"expires_in"`
}

func (s *AuthService) LoginWithFirebase(ctx context.Context, idToken, name, city string) (AuthResult, error) {
	if s.firebaseTokens == nil {
		return AuthResult{}, domain.ErrUnavailable
	}
	idToken = strings.TrimSpace(idToken)
	if idToken == "" || len(idToken) > 8192 {
		return AuthResult{}, domain.ErrInvalid
	}

	identity, err := s.firebaseTokens.Verify(ctx, idToken)
	if err != nil {
		return AuthResult{}, fmt.Errorf("%w: Firebase ID token verification failed: %w", domain.ErrUnauthorized, err)
	}
	identity.UID = strings.TrimSpace(identity.UID)
	identity.Email = strings.ToLower(strings.TrimSpace(identity.Email))
	if identity.UID == "" || len(identity.UID) > 128 || !identity.EmailVerified {
		return AuthResult{}, domain.ErrUnauthorized
	}
	address, emailErr := mail.ParseAddress(identity.Email)
	if emailErr != nil || address.Address != identity.Email || len(identity.Email) > 255 {
		return AuthResult{}, domain.ErrUnauthorized
	}

	name = strings.TrimSpace(name)
	city = strings.TrimSpace(city)
	if name == "" {
		name = "Pembaca"
	}
	if len(name) < 2 || len(name) > 120 || len(city) > 120 {
		return AuthResult{}, domain.ErrInvalid
	}
	user, err := s.store.UpsertFirebaseUser(ctx, identity.UID, identity.Email, name, city)
	if err != nil {
		return AuthResult{}, err
	}
	return s.issue(user)
}

func (s *AuthService) Me(ctx context.Context, userID string) (domain.User, error) {
	return s.store.GetUser(ctx, userID)
}

func (s *AuthService) UpdateCity(ctx context.Context, userID, city string) (domain.User, error) {
	city = strings.TrimSpace(city)
	if city == "" || len(city) > 120 {
		return domain.User{}, domain.ErrInvalid
	}
	return s.store.UpdateUserCity(ctx, userID, city)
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
