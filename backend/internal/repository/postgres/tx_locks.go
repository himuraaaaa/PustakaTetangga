package postgres

import (
	"github.com/pustakatetangga/backend/internal/domain"
)

func (t *postgresTx) LockUser(id string) (domain.User, error) {
	var user domain.User
	err := t.tx.QueryRowContext(t.ctx, `
		SELECT id::text,name,email,role,city,reputation_score,created_at
		FROM users WHERE id=$1 FOR UPDATE`, id).
		Scan(&user.ID, &user.Name, &user.Email, &user.Role, &user.City, &user.ReputationScore, &user.CreatedAt)
	return user, normalizeDBError(err)
}

func (t *postgresTx) LockCopy(id string) (domain.BookCopy, string, error) {
	var item domain.BookCopy
	var title string
	err := t.tx.QueryRowContext(t.ctx, `
		SELECT c.id::text,c.book_id::text,c.owner_id::text,c.holder_id::text,c.condition,c.status,c.notes,c.created_at,b.title
		FROM book_copies c JOIN books b ON b.id=c.book_id WHERE c.id=$1 FOR UPDATE OF c`, id).
		Scan(&item.ID, &item.BookID, &item.OwnerID, &item.HolderID, &item.Condition, &item.Status, &item.Notes, &item.CreatedAt, &title)
	return item, title, normalizeDBError(err)
}

func (t *postgresTx) LockLoan(id string) (domain.Loan, domain.BookCopy, string, error) {
	var loan domain.Loan
	var copy domain.BookCopy
	var title string
	err := t.tx.QueryRowContext(t.ctx, `
		SELECT l.id::text,l.copy_id::text,l.borrower_id::text,l.status,l.duration_days,l.requested_at,
			l.approved_at,l.owner_confirmed_at,l.borrower_confirmed_at,l.handed_over_at,l.due_date,
			l.returned_at,l.extended_count,l.extension_requested,l.reject_reason,r.score,
			c.id::text,c.book_id::text,c.owner_id::text,c.holder_id::text,c.condition,c.status,c.notes,c.created_at,b.title
		FROM loans l JOIN book_copies c ON c.id=l.copy_id JOIN books b ON b.id=c.book_id
		LEFT JOIN loan_ratings r ON r.loan_id=l.id
		WHERE l.id=$1 FOR UPDATE OF l,c`, id).
		Scan(&loan.ID, &loan.CopyID, &loan.BorrowerID, &loan.Status, &loan.DurationDays, &loan.RequestedAt,
			&loan.ApprovedAt, &loan.OwnerConfirmedAt, &loan.BorrowerConfirmedAt, &loan.HandedOverAt,
			&loan.DueDate, &loan.ReturnedAt, &loan.ExtendedCount, &loan.ExtensionRequested, &loan.RejectReason, &loan.OwnerRating,
			&copy.ID, &copy.BookID, &copy.OwnerID, &copy.HolderID, &copy.Condition, &copy.Status, &copy.Notes, &copy.CreatedAt, &title)
	return loan, copy, title, normalizeDBError(err)
}

func (t *postgresTx) CountActiveBorrowerLoans(userID string) (int, error) {
	var count int
	err := t.tx.QueryRowContext(t.ctx, `
		SELECT count(*) FROM loans WHERE borrower_id=$1 AND status IN ('requested','approved','handed_over','overdue')`, userID).Scan(&count)
	return count, normalizeDBError(err)
}

func (t *postgresTx) CountActiveCopyLoans(copyID string) (int, error) {
	var count int
	err := t.tx.QueryRowContext(t.ctx, `
		SELECT count(*) FROM loans WHERE copy_id=$1 AND status IN ('requested','approved','handed_over','overdue')`, copyID).Scan(&count)
	return count, normalizeDBError(err)
}

func (t *postgresTx) HasLoanHistory(copyID string) (bool, error) {
	var exists bool
	err := t.tx.QueryRowContext(t.ctx, `SELECT EXISTS(SELECT 1 FROM loans WHERE copy_id=$1)`, copyID).Scan(&exists)
	return exists, normalizeDBError(err)
}
