package repository

import (
	"context"
	"time"

	"github.com/pustakatetangga/backend/internal/domain"
)

type Store interface {
	WithTx(context.Context, func(Tx) error) error
	FindUserByEmail(context.Context, string) (domain.User, string, error)
	GetUser(context.Context, string) (domain.User, error)
	UpdateUserCity(context.Context, string, string) (domain.User, error)
	CreateUser(context.Context, string, string, string, string, string) (domain.User, error)
	ListCategories(context.Context) ([]domain.Category, error)
	CreateCategory(context.Context, string) (domain.Category, error)
	ListBooks(context.Context, string, string, string, int, int) ([]domain.Book, int, error)
	GetBook(context.Context, string) (domain.Book, error)
	CreateBook(context.Context, domain.Book) (domain.Book, error)
	ListCopies(context.Context, string, string, string) ([]domain.BookCopy, error)
	GetCopy(context.Context, string) (domain.BookCopy, error)
	CreateCopy(context.Context, domain.BookCopy) (domain.BookCopy, error)
	ListLoans(context.Context, string, string) ([]domain.Loan, error)
	ListAdminLoans(context.Context) ([]domain.Loan, error)
	GetLoan(context.Context, string) (domain.Loan, error)
	ListLoanEvents(context.Context, string) ([]domain.LoanEvent, error)
	ListWaitlist(context.Context, string) ([]domain.WaitlistEntry, error)
	RemoveWaitlist(context.Context, string, string) error
	ListNotifications(context.Context, string, bool) ([]domain.Notification, error)
	MarkNotificationRead(context.Context, string, string, bool) error
	ListReputationEvents(context.Context, string) ([]domain.ReputationEvent, error)
	AdminSummary(context.Context) (map[string]any, error)
}

type Tx interface {
	LockUser(string) (domain.User, error)
	LockCopy(string) (domain.BookCopy, string, error)
	LockLoan(string) (domain.Loan, domain.BookCopy, string, error)
	CountActiveBorrowerLoans(string) (int, error)
	CountActiveCopyLoans(string) (int, error)
	DailyPositiveReputation(string, time.Time) (int, error)
	CountHighScoreCleanReturns(string) (int, error)
	CountPairReputation(string, string, string, time.Time) (bool, error)
	HasReputationEvent(string, string, string) (bool, error)
	HasLoanHistory(string) (bool, error)
	CreateBook(domain.Book) (domain.Book, error)
	CreateCopy(domain.BookCopy) (domain.BookCopy, error)
	InsertLoan(domain.Loan) (domain.Loan, error)
	SaveLoan(domain.Loan) error
	SaveCopy(domain.BookCopy) error
	SaveCopyDetails(domain.BookCopy) error
	DeleteCopy(string) error
	AddLoanEvent(string, string, *string, string, string, time.Time) error
	AddNotification(string, string, *string, string, time.Time) error
	SetReputationScore(string, int) error
	AddReputationEvent(domain.ReputationEvent) error
	SaveLoanRating(string, string, string, int, time.Time) error
	AddWaitlist(string, string, time.Time) (domain.WaitlistEntry, error)
	FirstUnnotifiedWaiter(string) (domain.WaitlistEntry, error)
	MarkWaiterNotified(string, time.Time) error
	OverdueLoans(time.Time) ([]domain.Loan, error)
	DueSoonLoans(time.Time, time.Time) ([]domain.Loan, error)
	UnconfirmedHandoverLoans(time.Time) ([]string, error)
	HasDueSoonNotification(string, time.Time) (bool, error)
}
