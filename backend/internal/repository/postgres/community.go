package postgres

import (
	"context"

	"github.com/pustakatetangga/backend/internal/domain"
)

func (p *Postgres) ListWaitlist(ctx context.Context, copyID string) ([]domain.WaitlistEntry, error) {
	rows, err := p.db.QueryContext(ctx, `
		SELECT id::text, copy_id::text, user_id::text, created_at, notified_at
		FROM waitlists WHERE copy_id=$1 ORDER BY created_at,id`, copyID)
	if err != nil {
		return nil, normalizeDBError(err)
	}
	defer rows.Close()
	items := make([]domain.WaitlistEntry, 0)
	for rows.Next() {
		var item domain.WaitlistEntry
		if err := rows.Scan(&item.ID, &item.CopyID, &item.UserID, &item.CreatedAt, &item.NotifiedAt); err != nil {
			return nil, err
		}
		items = append(items, item)
	}
	return items, rows.Err()
}

func (p *Postgres) RemoveWaitlist(ctx context.Context, copyID, userID string) error {
	result, err := p.db.ExecContext(ctx, `DELETE FROM waitlists WHERE copy_id=$1 AND user_id=$2`, copyID, userID)
	if err != nil {
		return normalizeDBError(err)
	}
	count, err := result.RowsAffected()
	if err != nil {
		return err
	}
	if count == 0 {
		return domain.ErrNotFound
	}
	return nil
}

func (p *Postgres) ListNotifications(ctx context.Context, userID string, unreadOnly bool) ([]domain.Notification, error) {
	rows, err := p.db.QueryContext(ctx, `
		SELECT id::text, user_id::text, type, loan_id::text, message, read_at, created_at
		FROM notifications WHERE user_id=$1 AND (NOT $2 OR read_at IS NULL)
		ORDER BY created_at DESC LIMIT 200`, userID, unreadOnly)
	if err != nil {
		return nil, normalizeDBError(err)
	}
	defer rows.Close()
	items := make([]domain.Notification, 0)
	for rows.Next() {
		var item domain.Notification
		if err := rows.Scan(&item.ID, &item.UserID, &item.Type, &item.LoanID, &item.Message, &item.ReadAt, &item.CreatedAt); err != nil {
			return nil, err
		}
		items = append(items, item)
	}
	return items, rows.Err()
}

func (p *Postgres) MarkNotificationRead(ctx context.Context, notificationID, userID string, all bool) error {
	query := `UPDATE notifications SET read_at=COALESCE(read_at,now()) WHERE user_id=$1`
	args := []any{userID}
	if !all {
		query += ` AND id=$2`
		args = append(args, notificationID)
	}
	result, err := p.db.ExecContext(ctx, query, args...)
	if err != nil {
		return normalizeDBError(err)
	}
	count, err := result.RowsAffected()
	if err != nil {
		return err
	}
	if count == 0 && !all {
		return domain.ErrNotFound
	}
	return nil
}

func (p *Postgres) ListReputationEvents(ctx context.Context, userID string) ([]domain.ReputationEvent, error) {
	rows, err := p.db.QueryContext(ctx, `
		SELECT id::text, user_id::text, loan_id::text, counterparty_id::text, event_type,
			delta, score_before, score_after, pair_counted, reason, created_at
		FROM reputation_events WHERE user_id=$1 ORDER BY created_at DESC LIMIT 200`, userID)
	if err != nil {
		return nil, normalizeDBError(err)
	}
	defer rows.Close()
	items := make([]domain.ReputationEvent, 0)
	for rows.Next() {
		var item domain.ReputationEvent
		if err := rows.Scan(&item.ID, &item.UserID, &item.LoanID, &item.CounterpartyID, &item.EventType,
			&item.Delta, &item.ScoreBefore, &item.ScoreAfter, &item.PairCounted, &item.Reason, &item.CreatedAt); err != nil {
			return nil, err
		}
		items = append(items, item)
	}
	return items, rows.Err()
}
