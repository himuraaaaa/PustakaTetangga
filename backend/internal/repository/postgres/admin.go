package postgres

import (
	"context"
)

func (p *Postgres) AdminSummary(ctx context.Context) (map[string]any, error) {
	var users, books, copies, activeLoans, overdueLoans int
	if err := p.db.QueryRowContext(ctx, `SELECT
		(SELECT count(*) FROM users), (SELECT count(*) FROM books), (SELECT count(*) FROM book_copies),
		(SELECT count(*) FROM loans WHERE status IN ('requested','approved','handed_over','overdue')),
		(SELECT count(*) FROM loans WHERE status='overdue')`).Scan(&users, &books, &copies, &activeLoans, &overdueLoans); err != nil {
		return nil, normalizeDBError(err)
	}
	return map[string]any{
		"users": users, "books": books, "copies": copies,
		"active_loans": activeLoans, "overdue_loans": overdueLoans,
	}, nil
}
