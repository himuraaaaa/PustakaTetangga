package lending

import (
	"context"
	"fmt"

	"github.com/pustakatetangga/backend/internal/domain"
	"github.com/pustakatetangga/backend/internal/repository"
)

func (s *LendingService) RateLoan(ctx context.Context, actorID, loanID string, score int) (domain.Loan, error) {
	if score < 1 || score > 5 {
		return domain.Loan{}, domain.ErrInvalid
	}
	var result domain.Loan
	err := s.store.WithTx(ctx, func(tx repository.Tx) error {
		loan, copy, title, err := tx.LockLoan(loanID)
		if err != nil {
			return err
		}
		if copy.OwnerID != actorID {
			return domain.ErrForbidden
		}
		if loan.Status != "returned" {
			return domain.ErrConflict
		}
		if loan.OwnerRating != nil {
			return domain.ErrConflict
		}
		now := s.now().UTC()
		if err := tx.SaveLoanRating(loan.ID, actorID, loan.BorrowerID, score, now); err != nil {
			return err
		}
		user, err := tx.LockUser(loan.BorrowerID)
		if err != nil {
			return err
		}
		delta := ownerRatingDelta(score)
		reason := fmt.Sprintf("Mendapat rating %d/5 dari pemilik untuk %q.", score, title)
		event, err := applyReputationChange(
			tx, user, copy.OwnerID, loan.ID, "owner_rating", reason, delta, true, now,
		)
		if err != nil {
			return err
		}
		message := fmt.Sprintf("Pemilik memberi rating %d/5 untuk transaksi %q. Perubahan reputasi: %s.", score, title, signedPoints(event.Delta))
		if err := tx.AddNotification(loan.BorrowerID, "loan_rated", &loan.ID, message, now); err != nil {
			return err
		}
		loan.OwnerRating = &score
		result = loan
		return nil
	})
	return result, err
}
