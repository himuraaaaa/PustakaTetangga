package postgres

import (
	"time"

	"github.com/pustakatetangga/backend/internal/domain"
)

func (t *postgresTx) InsertLoan(item domain.Loan) (domain.Loan, error) {
	var result domain.Loan
	err := t.tx.QueryRowContext(t.ctx, `
		INSERT INTO loans(copy_id,borrower_id,status,duration_days,requested_at)
		VALUES($1,$2,$3,$4,$5)
		RETURNING id::text,copy_id::text,borrower_id::text,status,duration_days,requested_at,
			approved_at,owner_confirmed_at,borrower_confirmed_at,handed_over_at,due_date,returned_at,
			extended_count,extension_requested,reject_reason`,
		item.CopyID, item.BorrowerID, item.Status, item.DurationDays, item.RequestedAt).
		Scan(&result.ID, &result.CopyID, &result.BorrowerID, &result.Status, &result.DurationDays, &result.RequestedAt,
			&result.ApprovedAt, &result.OwnerConfirmedAt, &result.BorrowerConfirmedAt, &result.HandedOverAt,
			&result.DueDate, &result.ReturnedAt, &result.ExtendedCount, &result.ExtensionRequested, &result.RejectReason)
	return result, normalizeDBError(err)
}

func (t *postgresTx) SaveLoan(item domain.Loan) error {
	_, err := t.tx.ExecContext(t.ctx, `
		UPDATE loans SET status=$2, duration_days=$3, approved_at=$4, owner_confirmed_at=$5,
			borrower_confirmed_at=$6, handed_over_at=$7, due_date=$8, returned_at=$9,
			extended_count=$10, extension_requested=$11, reject_reason=$12 WHERE id=$1`,
		item.ID, item.Status, item.DurationDays, item.ApprovedAt, item.OwnerConfirmedAt,
		item.BorrowerConfirmedAt, item.HandedOverAt, item.DueDate, item.ReturnedAt,
		item.ExtendedCount, item.ExtensionRequested, item.RejectReason)
	return normalizeDBError(err)
}

func (t *postgresTx) AddLoanEvent(loanID, actorID string, fromStatus *string, toStatus, note string, at time.Time) error {
	_, err := t.tx.ExecContext(t.ctx, `
		INSERT INTO loan_events(loan_id,actor_id,from_status,to_status,note,created_at)
		VALUES($1,$2,$3,$4,$5,$6)`, loanID, actorID, fromStatus, toStatus, note, at)
	return normalizeDBError(err)
}

func (t *postgresTx) AddNotification(userID, notificationType string, loanID *string, message string, at time.Time) error {
	_, err := t.tx.ExecContext(t.ctx, `
		INSERT INTO notifications(user_id,type,loan_id,message,created_at)
		VALUES($1,$2,$3,$4,$5)`, userID, notificationType, loanID, message, at)
	return normalizeDBError(err)
}

func (t *postgresTx) SetReputationScore(userID string, score int) error {
	_, err := t.tx.ExecContext(t.ctx, `UPDATE users SET reputation_score=$2 WHERE id=$1`, userID, score)
	return normalizeDBError(err)
}

func (t *postgresTx) AddReputationEvent(event domain.ReputationEvent) error {
	_, err := t.tx.ExecContext(t.ctx, `
		INSERT INTO reputation_events(
			user_id,loan_id,counterparty_id,event_type,delta,score_before,score_after,pair_counted,reason,created_at
		) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
		event.UserID, event.LoanID, event.CounterpartyID, event.EventType, event.Delta,
		event.ScoreBefore, event.ScoreAfter, event.PairCounted, event.Reason, event.CreatedAt)
	return normalizeDBError(err)
}

func (t *postgresTx) SaveLoanRating(loanID, raterID, rateeID string, score int, at time.Time) error {
	_, err := t.tx.ExecContext(t.ctx, `
		INSERT INTO loan_ratings(loan_id,rater_id,ratee_id,score,created_at)
		VALUES($1,$2,$3,$4,$5)`, loanID, raterID, rateeID, score, at)
	return normalizeDBError(err)
}
