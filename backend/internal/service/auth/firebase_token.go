package auth

import (
	"context"
	"fmt"
	"strings"

	"github.com/coreos/go-oidc/v3/oidc"
)

const firebaseSigningKeysURL = "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com"

type firebaseOIDCTokenVerifier struct {
	verifier *oidc.IDTokenVerifier
}

func NewFirebaseTokenVerifier(projectID string) (FirebaseTokenVerifier, error) {
	projectID = strings.TrimSpace(projectID)
	if projectID == "" || strings.ContainsAny(projectID, "/?#") {
		return nil, fmt.Errorf("invalid Firebase project ID")
	}

	issuer := "https://securetoken.google.com/" + projectID
	keySet := oidc.NewRemoteKeySet(context.Background(), firebaseSigningKeysURL)
	return &firebaseOIDCTokenVerifier{
		verifier: oidc.NewVerifier(issuer, keySet, &oidc.Config{ClientID: projectID}),
	}, nil
}

func (v *firebaseOIDCTokenVerifier) Verify(ctx context.Context, rawToken string) (FirebaseIdentity, error) {
	token, err := v.verifier.Verify(ctx, rawToken)
	if err != nil {
		return FirebaseIdentity{}, err
	}

	var claims struct {
		Email         string `json:"email"`
		EmailVerified bool   `json:"email_verified"`
	}
	if err := token.Claims(&claims); err != nil {
		return FirebaseIdentity{}, fmt.Errorf("decode Firebase token claims: %w", err)
	}
	return FirebaseIdentity{
		UID:           token.Subject,
		Email:         claims.Email,
		EmailVerified: claims.EmailVerified,
	}, nil
}
