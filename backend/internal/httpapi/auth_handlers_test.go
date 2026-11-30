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

func TestReputationLoanErrorsExplainNextStep(t *testing.T) {
	tests := []struct {
		name        string
		err         error
		status      int
		errorCode   string
		messagePart string
	}{
		{
			name:        "score below minimum",
			err:         domain.ErrReputationTooLow,
			status:      http.StatusForbidden,
			errorCode:   `"reputation_too_low"`,
			messagePart: "memulihkan skor",
		},
		{
			name:        "active tier limit reached",
			err:         domain.ErrLoanLimit,
			status:      http.StatusConflict,
			errorCode:   `"loan_limit_reached"`,
			messagePart: "tier reputasimu",
		},
	}
	for _, test := range tests {
		t.Run(test.name, func(t *testing.T) {
			gin.SetMode(gin.TestMode)
			router := gin.New()
			router.GET("/", func(c *gin.Context) { respondError(c, test.err) })
			response := httptest.NewRecorder()
			router.ServeHTTP(response, httptest.NewRequest(http.MethodGet, "/", nil))
			body := response.Body.String()
			if response.Code != test.status ||
				!strings.Contains(body, test.errorCode) ||
				!strings.Contains(body, test.messagePart) {
				t.Fatalf("reputation error response = %d/%s", response.Code, body)
			}
		})
	}
}
