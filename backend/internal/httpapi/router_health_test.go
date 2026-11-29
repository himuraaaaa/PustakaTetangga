package httpapi

import (
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/pustakatetangga/backend/internal/config"
)

func TestHealthEndpoint(t *testing.T) {
	router := NewRouter(config.Config{JWTSecret: "test-secret-with-at-least-32-characters"}, nil, nil, nil)
	request := httptest.NewRequest(http.MethodGet, "/health", nil)
	response := httptest.NewRecorder()

	router.ServeHTTP(response, request)

	if response.Code != http.StatusOK {
		t.Fatalf("health status = %d, want %d", response.Code, http.StatusOK)
	}
}
