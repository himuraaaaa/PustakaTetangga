package httpapi

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/pustakatetangga/backend/internal/config"
	"github.com/pustakatetangga/backend/internal/service/lending"
)

func TestAdminOverdueJobReturnsSchedulerResult(t *testing.T) {
	secret := "test-secret-with-at-least-32-characters"
	router := NewRouter(config.Config{JWTSecret: secret}, nil, nil,
		lending.NewLending(routerTestStore{}))
	request := httptest.NewRequest(http.MethodPost, "/api/v1/admin/jobs/overdue", nil)
	request.Header.Set("Authorization", "Bearer "+signedTestToken(t, secret, "admin-id", "admin"))
	response := httptest.NewRecorder()

	router.ServeHTTP(response, request)

	if response.Code != http.StatusOK {
		t.Fatalf("admin overdue job status = %d, want %d: %s", response.Code, http.StatusOK, response.Body)
	}
	var body struct {
		Data map[string]int `json:"data"`
	}
	if err := json.Unmarshal(response.Body.Bytes(), &body); err != nil {
		t.Fatalf("decode admin overdue job response: %v", err)
	}
	if body.Data["overdue_transitioned"] != 0 || body.Data["reminders_sent"] != 0 {
		t.Fatalf("admin overdue job result = %v, want zero counts", body.Data)
	}
}

func TestAdminLoansRejectsMember(t *testing.T) {
	secret := "test-secret-with-at-least-32-characters"
	router := NewRouter(config.Config{JWTSecret: secret}, nil, nil, nil)
	request := httptest.NewRequest(http.MethodGet, "/api/v1/admin/loans", nil)
	request.Header.Set("Authorization", "Bearer "+signedTestToken(t, secret, "member-id", "member"))
	response := httptest.NewRecorder()

	router.ServeHTTP(response, request)

	if response.Code != http.StatusForbidden {
		t.Fatalf("admin loans status = %d, want %d", response.Code, http.StatusForbidden)
	}
}
