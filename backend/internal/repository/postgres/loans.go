package postgres

import (
	"context"

	"github.com/pustakatetangga/backend/internal/domain"
)

func (p *Postgres) ListLoans(ctx context.Context, userID, status string) ([]domain.Loan, error) {
	rows, err := p.db.QueryContext(ctx, `
		SELECT l.id::text, l.copy_id::text, l.borrower_id::text, l.status, l.duration_days, l.requested_at,
			l.approved_at, l.owner_confirmed_at, l.borrower_confirmed_at, l.handed_over_at,
			l.due_date, l.returned_at, l.extended_count, l.extension_requested, l.reject_reason, r.score
		FROM loans l JOIN book_copies c ON c.id=l.copy_id
		LEFT JOIN loan_ratings r ON r.loan_id=l.id
		WHERE ($1 = '' OR l.borrower_id=$1::uuid OR c.owner_id=$1::uuid)
			AND ($2 = '' OR l.status=$2)
		ORDER BY l.requested_at DESC`, userID, status)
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

func (p *Postgres) ListAdminLoans(ctx context.Context) ([]domain.Loan, error) {
	rows, err := p.db.QueryContext(ctx, `
		SELECT id::text, copy_id::text, borrower_id::text, status, duration_days, requested_at,
			approved_at, owner_confirmed_at, borrower_confirmed_at, handed_over_at,
			due_date, returned_at, extended_count, extension_requested, reject_reason, r.score
		FROM loans l LEFT JOIN loan_ratings r ON r.loan_id=l.id ORDER BY requested_at DESC`)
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

func (p *Postgres) GetLoan(ctx context.Context, id string) (domain.Loan, error) {
	return scanLoan(p.db.QueryRowContext(ctx, `
		SELECT id::text, copy_id::text, borrower_id::text, status, duration_days, requested_at,
			approved_at, owner_confirmed_at, borrower_confirmed_at, handed_over_at,
			due_date, returned_at, extended_count, extension_requested, reject_reason, r.score
		FROM loans l LEFT JOIN loan_ratings r ON r.loan_id=l.id WHERE l.id=$1`, id))
}

func (p *Postgres) ListLoanEvents(ctx context.Context, loanID string) ([]domain.LoanEvent, error) {
	rows, err := p.db.QueryContext(ctx, `
		SELECT id::text, loan_id::text, actor_id, from_status, to_status, note, created_at
		FROM loan_events WHERE loan_id=$1 ORDER BY created_at`, loanID)
	if err != nil {
		return nil, normalizeDBError(err)
	}
	defer rows.Close()
	items := make([]domain.LoanEvent, 0)
	for rows.Next() {
		var item domain.LoanEvent
		if err := rows.Scan(&item.ID, &item.LoanID, &item.ActorID, &item.FromStatus, &item.ToStatus, &item.Note, &item.CreatedAt); err != nil {
			return nil, err
		}
		items = append(items, item)
	}
	return items, rows.Err()
}
