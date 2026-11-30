package lending

import (
	"fmt"
	"time"

	"github.com/pustakatetangga/backend/internal/domain"
	"github.com/pustakatetangga/backend/internal/repository"
)

const (
	dailyReputationRecoveryLimit = 4
)

func cleanReturnReward(tx repository.Tx, user domain.User) (int, string, error) {
	if user.ReputationScore < 100 {
		return 2, "Loan selesai tepat waktu.", nil
	}
	count, err := tx.CountHighScoreCleanReturns(user.ID)
	if err != nil {
		return 0, "", err
	}
	delta, reason := cleanReturnRewardFor(user.ReputationScore, count)
	return delta, reason, nil
}

func cleanReturnRewardFor(score, count int) (int, string) {
	if score < 100 {
		return 2, "Loan selesai tepat waktu."
	}
	progress := count%3 + 1
	if progress == 3 {
		return 1, "Loan bersih ke-3 pada tier skor 100+."
	}
	return 0, fmt.Sprintf("Loan bersih %d/3 pada tier skor 100+.", progress)
}

func ownerRatingDelta(score int) int {
	if score <= 2 {
		return -3
	}
	if score >= 4 {
		return 1
	}
	return 0
}

func capDailyRecovery(proposed, earnedToday int) int {
	if proposed <= 0 {
		return proposed
	}
	remaining := dailyReputationRecoveryLimit - earnedToday
	if remaining < 0 {
		return 0
	}
	if proposed > remaining {
		return remaining
	}
	return proposed
}

func applyReputationChange(
	tx repository.Tx,
	user domain.User,
	counterpartyID string,
	loanID string,
	eventType string,
	reason string,
	proposedDelta int,
	pairLimited bool,
	at time.Time,
) (domain.ReputationEvent, error) {
	pairCounted := false
	if pairLimited {
		counted, err := tx.CountPairReputation(user.ID, counterpartyID, loanID, at)
		if err != nil {
			return domain.ReputationEvent{}, err
		}
		pairCounted = counted
		if !counted {
			proposedDelta = 0
			reason += " Tidak dihitung karena transaksi dengan akun ini sudah memberi poin dalam 30 hari terakhir."
		}
	}

	if proposedDelta > 0 {
		dayStart := time.Date(at.UTC().Year(), at.UTC().Month(), at.UTC().Day(), 0, 0, 0, 0, time.UTC)
		earnedToday, err := tx.DailyPositiveReputation(user.ID, dayStart)
		if err != nil {
			return domain.ReputationEvent{}, err
		}
		cappedDelta := capDailyRecovery(proposedDelta, earnedToday)
		if cappedDelta < proposedDelta {
			proposedDelta = cappedDelta
			reason += " Pemulihan dibatasi maksimal +4 poin per hari."
		}
	}

	before := user.ReputationScore
	after := domain.ClampReputationScore(before + proposedDelta)
	appliedDelta := after - before
	if appliedDelta == 0 && before == domain.MaxReputationScore && reason != "" {
		reason += " Skor sudah mencapai batas maksimal."
	}
	if appliedDelta == 0 && before == domain.MinReputationScore && proposedDelta < 0 {
		reason += " Skor sudah mencapai batas minimal."
	}
	if appliedDelta != 0 {
		if err := tx.SetReputationScore(user.ID, after); err != nil {
			return domain.ReputationEvent{}, err
		}
	}

	loanReference := loanID
	counterpartyReference := counterpartyID
	event := domain.ReputationEvent{
		UserID:         user.ID,
		LoanID:         &loanReference,
		CounterpartyID: &counterpartyReference,
		EventType:      eventType,
		Delta:          appliedDelta,
		ScoreBefore:    &before,
		ScoreAfter:     &after,
		PairCounted:    pairCounted,
		Reason:         reason,
		CreatedAt:      at,
	}
	if err := tx.AddReputationEvent(event); err != nil {
		return domain.ReputationEvent{}, err
	}
	return event, nil
}

func reputationDeltaForReturn(lateDays int) int {
	if lateDays <= 0 {
		return 0
	}
	delta := -5 - lateDays
	if delta < -15 {
		return -15
	}
	return delta
}

func signedPoints(delta int) string {
	if delta > 0 {
		return fmt.Sprintf("+%d", delta)
	}
	return fmt.Sprintf("%d", delta)
}
