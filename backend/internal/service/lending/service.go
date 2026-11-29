package lending

import (
	"context"
	"time"

	"github.com/pustakatetangga/backend/internal/domain"
	"github.com/pustakatetangga/backend/internal/repository"
	"github.com/pustakatetangga/backend/internal/validation"
)

type lendingStore interface {
	WithTx(context.Context, func(repository.Tx) error) error
	ListLoans(context.Context, string, string) ([]domain.Loan, error)
	ListAdminLoans(context.Context) ([]domain.Loan, error)
	GetLoan(context.Context, string) (domain.Loan, error)
	GetCopy(context.Context, string) (domain.BookCopy, error)
	ListLoanEvents(context.Context, string) ([]domain.LoanEvent, error)
	RemoveWaitlist(context.Context, string, string) error
	ListWaitlist(context.Context, string) ([]domain.WaitlistEntry, error)
	ListNotifications(context.Context, string, bool) ([]domain.Notification, error)
	MarkNotificationRead(context.Context, string, string, bool) error
	ListReputationEvents(context.Context, string) ([]domain.ReputationEvent, error)
}

const (
	defaultDurationDays = 14
	maxActiveLoans      = 3
	extensionDays       = 7
)

type LendingService struct {
	store lendingStore
	now   func() time.Time
}

func NewLending(store lendingStore) *LendingService {
	return &LendingService{store: store, now: time.Now}
}

func (s *LendingService) Loans(ctx context.Context, userID, status string) ([]domain.Loan, error) {
	if !validation.ValidID(userID) || !validLoanStatus(status) {
		return nil, domain.ErrInvalid
	}
	return s.store.ListLoans(ctx, userID, status)
}

func (s *LendingService) AdminLoans(ctx context.Context) ([]domain.Loan, error) {
	return s.store.ListAdminLoans(ctx)
}

func (s *LendingService) Loan(ctx context.Context, actorID, loanID string) (domain.Loan, []domain.LoanEvent, error) {
	loan, err := s.store.GetLoan(ctx, loanID)
	if err != nil {
		return domain.Loan{}, nil, err
	}
	copy, err := s.store.GetCopy(ctx, loan.CopyID)
	if err != nil {
		return domain.Loan{}, nil, err
	}
	if loan.BorrowerID != actorID && copy.OwnerID != actorID {
		return domain.Loan{}, nil, domain.ErrForbidden
	}
	events, err := s.store.ListLoanEvents(ctx, loanID)
	if err != nil {
		return domain.Loan{}, nil, err
	}
	return loan, events, nil
}

func validLoanStatus(status string) bool {
	switch status {
	case "", "requested", "approved", "handed_over", "returned", "rejected", "cancelled", "overdue", "disputed":
		return true
	default:
		return false
	}
}
