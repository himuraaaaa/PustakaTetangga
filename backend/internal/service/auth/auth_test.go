package auth

import (
	"context"
	"errors"
	"testing"
	"time"

	"github.com/golang-jwt/jwt/v5"
	"github.com/pustakatetangga/backend/internal/domain"
)

type testAuthStore struct {
	user         domain.User
	uid          string
	email        string
	name         string
	city         string
	upsertCalled bool
	upsertErr    error
}

func (s *testAuthStore) GetUser(context.Context, string) (domain.User, error) {
	return s.user, nil
}

func (s *testAuthStore) UpdateUserCity(_ context.Context, _ string, city string) (domain.User, error) {
	s.user.City = city
	return s.user, nil
}

func (s *testAuthStore) UpsertFirebaseUser(_ context.Context, uid, email, name, city string) (domain.User, error) {
	s.upsertCalled = true
	s.uid, s.email, s.name, s.city = uid, email, name, city
	if s.upsertErr != nil {
		return domain.User{}, s.upsertErr
	}
	return s.user, nil
}

type testFirebaseVerifier struct {
	identity FirebaseIdentity
	err      error
}

func (v testFirebaseVerifier) Verify(context.Context, string) (FirebaseIdentity, error) {
	return v.identity, v.err
}

func TestUpdateCityRequiresAndTrimsLocation(t *testing.T) {
	store := &testAuthStore{user: domain.User{ID: "user-123"}}
	service := NewAuth(store, "test-secret-with-at-least-32-characters", time.Hour, nil)

	user, err := service.UpdateCity(context.Background(), "user-123", "  Jakarta  ")
	if err != nil {
		t.Fatalf("UpdateCity() error = %v", err)
	}
	if user.City != "Jakarta" {
		t.Fatalf("UpdateCity() city = %q, want trimmed city", user.City)
	}
	if _, err := service.UpdateCity(context.Background(), "user-123", " "); !errors.Is(err, domain.ErrInvalid) {
		t.Fatalf("UpdateCity() blank error = %v, want invalid", err)
	}
}

func TestLoginWithFirebaseRequiresVerifiedEmail(t *testing.T) {
	store := &testAuthStore{}
	service := NewAuth(store, "test-secret-with-at-least-32-characters", time.Hour,
		testFirebaseVerifier{identity: FirebaseIdentity{
			UID: "firebase-uid", Email: "reader@example.com", EmailVerified: false,
		}})

	if _, err := service.LoginWithFirebase(context.Background(), "id-token", "Reader", "Jakarta"); !errors.Is(err, domain.ErrUnauthorized) {
		t.Fatalf("LoginWithFirebase() error = %v, want unauthorized", err)
	}
	if store.upsertCalled {
		t.Fatal("unverified Firebase identity reached user repository")
	}
}

func TestLoginWithFirebaseCreatesLocalSession(t *testing.T) {
	const secret = "test-secret-with-at-least-32-characters"
	user := domain.User{
		ID: "user-123", Name: "Existing Reader", Email: "reader@example.com",
		Role: domain.RoleMember, City: "Bandung", CreatedAt: time.Now(),
	}
	store := &testAuthStore{user: user}
	service := NewAuth(store, secret, time.Hour, testFirebaseVerifier{
		identity: FirebaseIdentity{
			UID: "firebase-uid", Email: "Reader@Example.com", EmailVerified: true,
		},
	})

	result, err := service.LoginWithFirebase(context.Background(), "id-token", " Ada Reader ", " Jakarta ")
	if err != nil {
		t.Fatalf("LoginWithFirebase() error = %v", err)
	}
	if !store.upsertCalled || store.uid != "firebase-uid" || store.email != "reader@example.com" ||
		store.name != "Ada Reader" || store.city != "Jakarta" {
		t.Fatalf("Firebase identity upsert values = (%q, %q, %q, %q), called=%t",
			store.uid, store.email, store.name, store.city, store.upsertCalled)
	}
	if result.User.ID != user.ID || result.AccessToken == "" || result.TokenType != "Bearer" {
		t.Fatalf("auth result = %+v, want local session for existing user", result)
	}

	parsed, err := jwt.Parse(result.AccessToken, func(token *jwt.Token) (any, error) {
		if token.Method != jwt.SigningMethodHS256 {
			t.Fatalf("JWT signing method = %v, want HS256", token.Method)
		}
		return []byte(secret), nil
	})
	if err != nil {
		t.Fatalf("parse issued local JWT: %v", err)
	}
	claims, ok := parsed.Claims.(jwt.MapClaims)
	if !ok || claims["sub"] != user.ID || claims["role"] != string(user.Role) {
		t.Fatalf("local JWT claims = %v, want subject and role for existing user", parsed.Claims)
	}
}

func TestLoginWithFirebaseRejectsUnavailableVerifierAndMalformedIdentity(t *testing.T) {
	store := &testAuthStore{}
	service := NewAuth(store, "test-secret-with-at-least-32-characters", time.Hour, nil)
	if _, err := service.LoginWithFirebase(context.Background(), "id-token", "Reader", ""); !errors.Is(err, domain.ErrUnavailable) {
		t.Fatalf("missing verifier error = %v, want unavailable", err)
	}

	service = NewAuth(store, "test-secret-with-at-least-32-characters", time.Hour, testFirebaseVerifier{
		identity: FirebaseIdentity{UID: "uid", Email: "invalid-email", EmailVerified: true},
	})
	if _, err := service.LoginWithFirebase(context.Background(), "id-token", "Reader", ""); !errors.Is(err, domain.ErrUnauthorized) {
		t.Fatalf("malformed identity error = %v, want unauthorized", err)
	}
	if store.upsertCalled {
		t.Fatal("malformed Firebase identity reached user repository")
	}
}

func TestLoginWithFirebasePreservesVerificationFailure(t *testing.T) {
	verificationErr := errors.New("Firebase signing keys unavailable")
	service := NewAuth(&testAuthStore{}, "test-secret-with-at-least-32-characters", time.Hour,
		testFirebaseVerifier{err: verificationErr})

	_, err := service.LoginWithFirebase(context.Background(), "id-token", "Reader", "")
	if !errors.Is(err, domain.ErrUnauthorized) || !errors.Is(err, verificationErr) {
		t.Fatalf("verification error = %v, want unauthorized with underlying verifier failure", err)
	}
}
