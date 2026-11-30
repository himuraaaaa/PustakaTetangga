package postgres

import (
	"database/sql"
	"errors"
	"sort"
	"time"
)

func (t *postgresTx) DailyPositiveReputation(userID string, since time.Time) (int, error) {
	var points int
	err := t.tx.QueryRowContext(t.ctx, `
		SELECT COALESCE(SUM(delta), 0)
		FROM reputation_events
		WHERE user_id=$1 AND created_at >= $2 AND delta > 0 AND event_type <> 'migration_clamp'`,
		userID, since).Scan(&points)
	return points, normalizeDBError(err)
}

func (t *postgresTx) CountHighScoreCleanReturns(userID string) (int, error) {
	var count int
	err := t.tx.QueryRowContext(t.ctx, `
		SELECT count(*)
		FROM reputation_events
		WHERE user_id=$1 AND event_type='clean_return' AND pair_counted=true AND score_before >= 100`,
		userID).Scan(&count)
	return count, normalizeDBError(err)
}

func (t *postgresTx) CountPairReputation(userID, counterpartyID, loanID string, at time.Time) (bool, error) {
	if userID == counterpartyID {
		return false, nil
	}
	pair := []string{userID, counterpartyID}
	sort.Strings(pair)
	var countedLoanID string
	err := t.tx.QueryRowContext(t.ctx, `
		INSERT INTO reputation_pair_cooldowns(user_low_id,user_high_id,loan_id,counted_at)
		VALUES($1,$2,$3,$4)
		ON CONFLICT(user_low_id,user_high_id) DO UPDATE SET
			loan_id=EXCLUDED.loan_id,
			counted_at=CASE
				WHEN reputation_pair_cooldowns.loan_id=EXCLUDED.loan_id
				THEN reputation_pair_cooldowns.counted_at
				ELSE EXCLUDED.counted_at
			END
		WHERE reputation_pair_cooldowns.loan_id=EXCLUDED.loan_id
			OR reputation_pair_cooldowns.counted_at <= $4 - INTERVAL '30 days'
		RETURNING loan_id::text`, pair[0], pair[1], loanID, at).Scan(&countedLoanID)
	if errors.Is(err, sql.ErrNoRows) {
		return false, nil
	}
	if err != nil {
		return false, normalizeDBError(err)
	}
	return true, nil
}

func (t *postgresTx) HasReputationEvent(userID, loanID, eventType string) (bool, error) {
	var exists bool
	err := t.tx.QueryRowContext(t.ctx, `
		SELECT EXISTS(
			SELECT 1 FROM reputation_events
			WHERE user_id=$1 AND loan_id=$2 AND event_type=$3
		)`, userID, loanID, eventType).Scan(&exists)
	return exists, normalizeDBError(err)
}

func (t *postgresTx) UnconfirmedHandoverLoans(cutoff time.Time) ([]string, error) {
	rows, err := t.tx.QueryContext(t.ctx, `
		SELECT id::text
		FROM loans
		WHERE status='approved' AND approved_at <= $1
			AND (owner_confirmed_at IS NULL OR borrower_confirmed_at IS NULL)
		ORDER BY approved_at,id`, cutoff)
	if err != nil {
		return nil, normalizeDBError(err)
	}
	defer rows.Close()
	ids := make([]string, 0)
	for rows.Next() {
		var id string
		if err := rows.Scan(&id); err != nil {
			return nil, err
		}
		ids = append(ids, id)
	}
	return ids, rows.Err()
}
