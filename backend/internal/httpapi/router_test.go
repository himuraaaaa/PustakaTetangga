package httpapi

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"github.com/golang-jwt/jwt/v5"
	"github.com/pustakatetangga/backend/internal/config"
	"github.com/pustakatetangga/backend/internal/domain"
	"github.com/pustakatetangga/backend/internal/repository"
	"github.com/pustakatetangga/backend/internal/service/lending"
)

type routerTestStore struct {
	repository.Store
	loan domain.Loan
	copy domain.BookCopy
}

func (s routerTestStore) GetLoan(context.Context, string) (domain.Loan, error) {
	return s.loan, nil
}

func (s routerTestStore) GetCopy(context.Context, string) (domain.BookCopy, error) {
	return s.copy, nil
}

func (routerTestStore) ListLoanEvents(context.Context, string) ([]domain.LoanEvent, error) {
	return nil, nil
}

func (s routerTestStore) WithTx(_ context.Context, operation func(repository.Tx) error) error {
	return operation(routerTestTx{loan: s.loan, copy: s.copy})
}

type routerTestTx struct {
	repository.Tx
	loan domain.Loan
	copy domain.BookCopy
}

func (tx routerTestTx) LockLoan(string) (domain.Loan, domain.BookCopy, string, error) {
	return tx.loan, tx.copy, "Test title", nil
}

func (routerTestTx) SaveLoan(domain.Loan) error {
	return nil
}

func (routerTestTx) AddLoanEvent(string, string, *string, string, string, time.Time) error {
	return nil
}

func (routerTestTx) AddNotification(string, string, *string, string, time.Time) error {
	return nil
}

func (routerTestTx) OverdueLoans(time.Time) ([]domain.Loan, error) {
	return nil, nil
}

func (routerTestTx) DueSoonLoans(time.Time, time.Time) ([]domain.Loan, error) {
	return nil, nil
}

func signedTestToken(t *testing.T, secret, userID, role string) string {
	t.Helper()
	token := jwt.NewWithClaims(jwt.SigningMethodHS256, jwt.MapClaims{
		"sub":  userID,
		"role": role,
		"exp":  time.Now().Add(time.Hour).Unix(),
	})
	signed, err := token.SignedString([]byte(secret))
	if err != nil {
		t.Fatal(err)
	}
	return signed
}

func TestHealthEndpoint(t *testing.T) {
	router := NewRouter(config.Config{JWTSecret: "test-secret-with-at-least-32-characters"}, nil, nil, nil)
	request := httptest.NewRequest(http.MethodGet, "/health", nil)
	response := httptest.NewRecorder()

	router.ServeHTTP(response, request)

	if response.Code != http.StatusOK {
		t.Fatalf("health status = %d, want %d", response.Code, http.StatusOK)
	}
}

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
	token := jwt.NewWithClaims(jwt.SigningMethodHS256, jwt.MapClaims{
		"sub":  "member-id",
		"role": "member",
		"exp":  time.Now().Add(time.Hour).Unix(),
	})
	signed, err := token.SignedString([]byte(secret))
	if err != nil {
		t.Fatal(err)
	}
	request := httptest.NewRequest(http.MethodGet, "/api/v1/admin/loans", nil)
	request.Header.Set("Authorization", "Bearer "+signed)
	response := httptest.NewRecorder()

	router.ServeHTTP(response, request)

	if response.Code != http.StatusForbidden {
		t.Fatalf("admin loans status = %d, want %d", response.Code, http.StatusForbidden)
	}
}
