package httpapi

import (
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"github.com/pustakatetangga/backend/internal/config"
	"github.com/pustakatetangga/backend/internal/service/auth"
)

func TestFirebaseAuthEndpointReportsMissingVerifier(t *testing.T) {
	authService := auth.NewAuth(nil, "test-secret-with-at-least-32-characters", time.Hour, nil)
	router := NewRouter(
		config.Config{JWTSecret: "test-secret-with-at-least-32-characters"},
		authService,
		nil,
		nil,
	)
	request := httptest.NewRequest(http.MethodPost, "/api/v1/auth/firebase", strings.NewReader(`{"id_token":"token"}`))
	request.Header.Set("Content-Type", "application/json")
	response := httptest.NewRecorder()

	router.ServeHTTP(response, request)

	if response.Code != http.StatusServiceUnavailable || !strings.Contains(response.Body.String(), `"auth_unavailable"`) {
		t.Fatalf("Firebase exchange status/body = %d/%s, want HTTP 503 auth_unavailable", response.Code, response.Body)
	}
}
