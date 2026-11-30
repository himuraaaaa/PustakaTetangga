package httpapi

import (
	"context"
	"testing"
	"time"

	"github.com/golang-jwt/jwt/v5"
	"github.com/pustakatetangga/backend/internal/domain"
	"github.com/pustakatetangga/backend/internal/repository"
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

func (routerTestTx) UnconfirmedHandoverLoans(time.Time) ([]string, error) {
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
