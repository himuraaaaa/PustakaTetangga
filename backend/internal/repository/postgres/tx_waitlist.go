package postgres

import (
	"time"

	"github.com/pustakatetangga/backend/internal/domain"
)

func (t *postgresTx) AddWaitlist(copyID, userID string, at time.Time) (domain.WaitlistEntry, error) {
	var item domain.WaitlistEntry
	err := t.tx.QueryRowContext(t.ctx, `
		INSERT INTO waitlists(copy_id,user_id,created_at) VALUES($1,$2,$3)
		RETURNING id::text,copy_id::text,user_id::text,created_at,notified_at`, copyID, userID, at).
		Scan(&item.ID, &item.CopyID, &item.UserID, &item.CreatedAt, &item.NotifiedAt)
	return item, normalizeDBError(err)
}

func (t *postgresTx) FirstUnnotifiedWaiter(copyID string) (domain.WaitlistEntry, error) {
	var item domain.WaitlistEntry
	err := t.tx.QueryRowContext(t.ctx, `
		SELECT id::text,copy_id::text,user_id::text,created_at,notified_at
		FROM waitlists WHERE copy_id=$1 AND notified_at IS NULL ORDER BY created_at,id LIMIT 1 FOR UPDATE`, copyID).
		Scan(&item.ID, &item.CopyID, &item.UserID, &item.CreatedAt, &item.NotifiedAt)
	return item, normalizeDBError(err)
}

func (t *postgresTx) MarkWaiterNotified(id string, at time.Time) error {
	_, err := t.tx.ExecContext(t.ctx, `UPDATE waitlists SET notified_at=$2 WHERE id=$1`, id, at)
	return normalizeDBError(err)
}

func (t *postgresTx) OverdueLoans(now time.Time) ([]domain.Loan, error) {
	rows, err := t.tx.QueryContext(t.ctx, `
		SELECT id::text,copy_id::text,borrower_id::text,status,duration_days,requested_at,
			approved_at,owner_confirmed_at,borrower_confirmed_at,handed_over_at,due_date,
			returned_at,extended_count,extension_requested,reject_reason,r.score
		FROM loans l LEFT JOIN loan_ratings r ON r.loan_id=l.id
		WHERE l.status='handed_over' AND l.due_date < $1 FOR UPDATE OF l`, now)
	if err != nil {
		return nil, normalizeDBError(err)
	}
	defer rows.Close()
	items := make([]domain.Loan, 0)
	for rows.Next() {
		item, err := scanLoan(rows)
		if err != nil {
			return nil, err
		}
		items = append(items, item)
	}
	return items, rows.Err()
}

func (t *postgresTx) DueSoonLoans(now, until time.Time) ([]domain.Loan, error) {
	rows, err := t.tx.QueryContext(t.ctx, `
		SELECT id::text,copy_id::text,borrower_id::text,status,duration_days,requested_at,
			approved_at,owner_confirmed_at,borrower_confirmed_at,handed_over_at,due_date,
			returned_at,extended_count,extension_requested,reject_reason,r.score
		FROM loans l LEFT JOIN loan_ratings r ON r.loan_id=l.id
		WHERE l.status='handed_over' AND l.due_date >= $1 AND l.due_date <= $2`, now, until)
	if err != nil {
		return nil, normalizeDBError(err)
	}
	defer rows.Close()
	items := make([]domain.Loan, 0)
	for rows.Next() {
		item, err := scanLoan(rows)
		if err != nil {
			return nil, err
		}
		items = append(items, item)
	}
	return items, rows.Err()
}

func (t *postgresTx) HasDueSoonNotification(loanID string, date time.Time) (bool, error) {
	var exists bool
	err := t.tx.QueryRowContext(t.ctx, `
		SELECT EXISTS(SELECT 1 FROM notifications WHERE loan_id=$1 AND type='due_soon' AND created_at >= $2 AND created_at < $3)`,
		loanID, date, date.Add(24*time.Hour)).Scan(&exists)
	return exists, normalizeDBError(err)
}
