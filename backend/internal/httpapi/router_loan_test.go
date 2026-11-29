package httpapi

import (
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/pustakatetangga/backend/internal/config"
	"github.com/pustakatetangga/backend/internal/domain"
	"github.com/pustakatetangga/backend/internal/service/lending"
)

func TestLoanDetailsAreLimitedToBorrowerAndOwner(t *testing.T) {
	secret := "test-secret-with-at-least-32-characters"
	store := routerTestStore{
		loan: domain.Loan{ID: "loan-id", CopyID: "copy-id", BorrowerID: "borrower-id"},
		copy: domain.BookCopy{ID: "copy-id", OwnerID: "owner-id"},
	}
	router := NewRouter(config.Config{JWTSecret: secret}, nil, nil, lending.NewLending(store))

	for _, testCase := range []struct {
		name   string
		userID string
		want   int
	}{
		{name: "borrower", userID: "borrower-id", want: http.StatusOK},
		{name: "owner", userID: "owner-id", want: http.StatusOK},
		{name: "unrelated member", userID: "other-member-id", want: http.StatusForbidden},
	} {
		t.Run(testCase.name, func(t *testing.T) {
			request := httptest.NewRequest(http.MethodGet, "/api/v1/loans/loan-id", nil)
			request.Header.Set("Authorization", "Bearer "+signedTestToken(t, secret, testCase.userID, "member"))
			response := httptest.NewRecorder()

			router.ServeHTTP(response, request)

			if response.Code != testCase.want {
				t.Fatalf("loan detail status = %d, want %d", response.Code, testCase.want)
			}
		})
	}
}

func TestOnlyCopyOwnerCanApproveLoan(t *testing.T) {
	secret := "test-secret-with-at-least-32-characters"
	store := routerTestStore{
		loan: domain.Loan{
			ID: "loan-id", CopyID: "copy-id", BorrowerID: "borrower-id", Status: "requested",
		},
		copy: domain.BookCopy{ID: "copy-id", OwnerID: "owner-id"},
	}
	router := NewRouter(config.Config{JWTSecret: secret}, nil, nil, lending.NewLending(store))

	for _, testCase := range []struct {
		name   string
		userID string
		want   int
	}{
		{name: "owner", userID: "owner-id", want: http.StatusOK},
		{name: "borrower", userID: "borrower-id", want: http.StatusForbidden},
		{name: "unrelated member", userID: "other-member-id", want: http.StatusForbidden},
	} {
		t.Run(testCase.name, func(t *testing.T) {
			request := httptest.NewRequest(http.MethodPost, "/api/v1/loans/loan-id/approve", nil)
			request.Header.Set("Authorization", "Bearer "+signedTestToken(t, secret, testCase.userID, "member"))
			response := httptest.NewRecorder()

			router.ServeHTTP(response, request)

			if response.Code != testCase.want {
				t.Fatalf("approve loan status = %d, want %d", response.Code, testCase.want)
			}
		})
	}
}
