package httpapi

import (
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"github.com/pustakatetangga/backend/internal/config"
)

func TestIPRateLimiterResetsAfterWindow(t *testing.T) {
	now := time.Date(2026, 11, 29, 0, 0, 0, 0, time.UTC)
	limiter := newIPRateLimiter(2, time.Minute)
	limiter.now = func() time.Time { return now }

	for range 2 {
		if allowed, _ := limiter.allow("192.0.2.1"); !allowed {
			t.Fatal("request was denied before reaching the configured limit")
		}
	}
	if allowed, retryAfter := limiter.allow("192.0.2.1"); allowed || retryAfter != time.Minute {
		t.Fatalf("limited request = (%t, %s), want (false, 1m)", allowed, retryAfter)
	}
	if allowed, _ := limiter.allow("192.0.2.2"); !allowed {
		t.Fatal("rate limit was shared across different client IPs")
	}

	now = now.Add(time.Minute)
	if allowed, _ := limiter.allow("192.0.2.1"); !allowed {
		t.Fatal("request remained blocked after the rate-limit window expired")
	}
}

func TestAuthRoutesApplyIndependentRateLimits(t *testing.T) {
	router := NewRouter(config.Config{JWTSecret: "test-secret-with-at-least-32-characters"}, nil, nil, nil)

	for index := 0; index < 5; index++ {
		if response := invalidAuthRequest(router, "/api/v1/auth/login"); response.Code != http.StatusBadRequest {
			t.Fatalf("login attempt %d status = %d, want %d", index+1, response.Code, http.StatusBadRequest)
		}
	}
	loginLimited := invalidAuthRequest(router, "/api/v1/auth/login")
	if loginLimited.Code != http.StatusTooManyRequests {
		t.Fatalf("sixth login attempt status = %d, want %d", loginLimited.Code, http.StatusTooManyRequests)
	}
	if loginLimited.Header().Get("Retry-After") == "" || !strings.Contains(loginLimited.Body.String(), `"code":"rate_limited"`) {
		t.Fatalf("rate-limit response missing Retry-After or error code: %s", loginLimited.Body)
	}

	for index := 0; index < 3; index++ {
		if response := invalidAuthRequest(router, "/api/v1/auth/register"); response.Code != http.StatusBadRequest {
			t.Fatalf("registration attempt %d status = %d, want %d", index+1, response.Code, http.StatusBadRequest)
		}
	}
	if response := invalidAuthRequest(router, "/api/v1/auth/register"); response.Code != http.StatusTooManyRequests {
		t.Fatalf("fourth registration attempt status = %d, want %d", response.Code, http.StatusTooManyRequests)
	}
}

func invalidAuthRequest(router http.Handler, path string) *httptest.ResponseRecorder {
	request := httptest.NewRequest(http.MethodPost, path, strings.NewReader("{"))
	request.Header.Set("Content-Type", "application/json")
	response := httptest.NewRecorder()
	router.ServeHTTP(response, request)
	return response
}
