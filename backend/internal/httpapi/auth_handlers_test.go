package httpapi

import (
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/pustakatetangga/backend/internal/config"
	"github.com/pustakatetangga/backend/internal/domain"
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

func TestProfileIncompleteErrorExplainsHowToContinue(t *testing.T) {
	gin.SetMode(gin.TestMode)
	router := gin.New()
	router.POST("/loans", func(c *gin.Context) {
		respondError(c, domain.ErrProfileIncomplete)
	})
	response := httptest.NewRecorder()

	router.ServeHTTP(response, httptest.NewRequest(http.MethodPost, "/loans", nil))

	if response.Code != http.StatusUnprocessableEntity ||
		!strings.Contains(response.Body.String(), `"profile_incomplete"`) ||
		!strings.Contains(response.Body.String(), "Lengkapi lokasi") {
		t.Fatalf("profile incomplete response = %d/%s, want actionable HTTP 422", response.Code, response.Body)
	}
}
