package httpapi

import (
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/pustakatetangga/backend/internal/config"
	"github.com/pustakatetangga/backend/internal/service/lending"
)

func TestOverdueCronEndpointRequiresSecret(t *testing.T) {
	const secret = "cron-secret-that-is-long-enough-for-tests"
	router := NewRouter(
		config.Config{CronSecret: secret, JWTSecret: "test-secret-with-at-least-32-characters"},
		nil,
		nil,
		lending.NewLending(routerTestStore{}),
	)

	tests := []struct {
		name       string
		secret     string
		wantStatus int
	}{
		{name: "missing", wantStatus: http.StatusUnauthorized},
		{name: "incorrect", secret: "wrong-secret", wantStatus: http.StatusUnauthorized},
		{name: "correct", secret: secret, wantStatus: http.StatusOK},
	}
	for _, test := range tests {
		t.Run(test.name, func(t *testing.T) {
			request := httptest.NewRequest(http.MethodGet, "/api/v1/internal/cron/overdue", nil)
			if test.secret != "" {
				request.Header.Set("Authorization", "Bearer "+test.secret)
			}
			response := httptest.NewRecorder()

			router.ServeHTTP(response, request)

			if response.Code != test.wantStatus {
				t.Fatalf("status = %d, want %d", response.Code, test.wantStatus)
			}
		})
	}
}

func TestOverdueCronEndpointRejectsWhenSecretIsNotConfigured(t *testing.T) {
	router := NewRouter(
		config.Config{JWTSecret: "test-secret-with-at-least-32-characters"},
		nil,
		nil,
		lending.NewLending(routerTestStore{}),
	)
	request := httptest.NewRequest(http.MethodGet, "/api/v1/internal/cron/overdue", nil)
	request.Header.Set("Authorization", "Bearer ")
	response := httptest.NewRecorder()

	router.ServeHTTP(response, request)

	if response.Code != http.StatusUnauthorized {
		t.Fatalf("status = %d, want %d", response.Code, http.StatusUnauthorized)
	}
}
