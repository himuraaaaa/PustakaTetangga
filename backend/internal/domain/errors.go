package domain

import "errors"

var (
	ErrNotFound          = errors.New("resource not found")
	ErrUnauthorized      = errors.New("unauthorized")
	ErrForbidden         = errors.New("forbidden")
	ErrConflict          = errors.New("conflict")
	ErrInvalid           = errors.New("invalid request")
	ErrProfileIncomplete = errors.New("profile incomplete")
	ErrLoanLimit         = errors.New("active loan limit reached")
	ErrReputationTooLow  = errors.New("reputation score too low")
	ErrInternal          = errors.New("internal error")
	ErrDuplicateEmail    = errors.New("email already registered")
	ErrUnavailable       = errors.New("service unavailable")
)
