package lending

import (
	"context"

	"fmt"

	"strings"

	"github.com/pustakatetangga/backend/internal/domain"

	"github.com/pustakatetangga/backend/internal/repository"
)

func (s *LendingService) RequestLoan(ctx context.Context, borrowerID, copyID string, duration int) (domain.Loan, error) {
	if duration == 0 {
		duration = defaultDurationDays
	}
	if duration < 3 {
		duration = 3
	}
	if duration > 30 {
		duration = 30
	}
	var result domain.Loan
	err := s.store.WithTx(ctx, func(tx repository.Tx) error {
		user, err := tx.LockUser(borrowerID)
		if err != nil {
			return err
		}
		if user.Role != domain.RoleMember && user.Role != domain.RoleAdmin {
			return domain.ErrForbidden
		}
		if strings.TrimSpace(user.City) == "" {
			return domain.ErrProfileIncomplete
		}
		tier := domain.TierForReputation(user.ReputationScore)
		if tier.MaxActiveLoans == 0 {
			return domain.ErrReputationTooLow
		}
		copy, title, err := tx.LockCopy(copyID)
		if err != nil {
			return err
		}
		if copy.OwnerID == borrowerID {
			return domain.ErrForbidden
		}
		if copy.Status != "available" {
			return domain.ErrConflict
		}
		count, err := tx.CountActiveBorrowerLoans(borrowerID)
		if err != nil {
			return err
		}
		if count >= tier.MaxActiveLoans {
			return domain.ErrLoanLimit
		}
		now := s.now().UTC()
		result, err = tx.InsertLoan(domain.Loan{
			CopyID: copyID, BorrowerID: borrowerID, Status: "requested",
			DurationDays: duration, RequestedAt: now,
		})
		if err != nil {
			return err
		}
		if err := tx.AddLoanEvent(result.ID, borrowerID, nil, "requested",
			fmt.Sprintf("Mengajukan pinjam %q selama %d hari.", title, duration), now); err != nil {
			return err
		}
		return tx.AddNotification(copy.OwnerID, "loan_requested", &result.ID,
			fmt.Sprintf("%s mengajukan permintaan pinjam untuk %q (%d hari).", user.Name, title, duration), now)
	})
	return result, err
}

func (s *LendingService) ApproveLoan(ctx context.Context, actorID, loanID string) (domain.Loan, error) {
	var result domain.Loan
	err := s.store.WithTx(ctx, func(tx repository.Tx) error {
		loan, copy, title, err := tx.LockLoan(loanID)
		if err != nil {
			return err
		}
		if copy.OwnerID != actorID {
			return domain.ErrForbidden
		}
		if loan.Status != "requested" {
			return domain.ErrConflict
		}
		now := s.now().UTC()
		from := loan.Status
		loan.Status, loan.ApprovedAt = "approved", &now
		if err := tx.SaveLoan(loan); err != nil {
			return err
		}
		if err := tx.AddLoanEvent(loanID, actorID, &from, "approved", "Permintaan disetujui pemilik.", now); err != nil {
			return err
		}
		if err := tx.AddNotification(loan.BorrowerID, "loan_approved", &loan.ID,
			fmt.Sprintf("Permintaan pinjam %q disetujui pemilik. Silakan jadwalkan serah-terima.", title), now); err != nil {
			return err
		}
		result = loan
		return nil
	})
	return result, err
}

func (s *LendingService) RejectLoan(ctx context.Context, actorID, loanID, reason string) (domain.Loan, error) {
	reason = strings.TrimSpace(reason)
	if reason == "" || len(reason) > 1000 {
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
		if loan.Status != "requested" {
			return domain.ErrConflict
		}
		now := s.now().UTC()
		from := loan.Status
		loan.Status, loan.RejectReason = "rejected", &reason
		if err := tx.SaveLoan(loan); err != nil {
			return err
		}
		if err := tx.AddLoanEvent(loanID, actorID, &from, "rejected", "Permintaan ditolak. Alasan: "+reason, now); err != nil {
			return err
		}
		if err := tx.AddNotification(loan.BorrowerID, "loan_rejected", &loan.ID,
			fmt.Sprintf("Permintaan pinjam %q ditolak. Alasan: %q.", title, reason), now); err != nil {
			return err
		}
		result = loan
		return nil
	})
	return result, err
}

func (s *LendingService) CancelLoan(ctx context.Context, actorID, loanID string) (domain.Loan, error) {
	var result domain.Loan
	err := s.store.WithTx(ctx, func(tx repository.Tx) error {
		loan, copy, title, err := tx.LockLoan(loanID)
		if err != nil {
			return err
		}
		if loan.BorrowerID != actorID {
			return domain.ErrForbidden
		}
		if loan.Status != "requested" && loan.Status != "approved" {
			return domain.ErrConflict
		}
		now := s.now().UTC()
		from := loan.Status
		loan.Status = "cancelled"
		if from == "approved" {
			user, err := tx.LockUser(loan.BorrowerID)
			if err != nil {
				return err
			}
			event, err := applyReputationChange(
				tx, user, copy.OwnerID, loan.ID, "cancel_after_approval",
				fmt.Sprintf("Membatalkan pinjaman %q setelah disetujui.", title), -3, false, now,
			)
			if err != nil {
				return err
			}
			if err := tx.AddNotification(loan.BorrowerID, "reputation_changed", &loan.ID,
				fmt.Sprintf("Pembatalan setelah disetujui mengurangi reputasi %s.", signedPoints(event.Delta)), now); err != nil {
				return err
			}
		}
		if err := tx.SaveLoan(loan); err != nil {
			return err
		}
		if err := tx.AddLoanEvent(loanID, actorID, &from, "cancelled", "Pengajuan dibatalkan oleh peminjam.", now); err != nil {
			return err
		}
		if err := tx.AddNotification(copy.OwnerID, "loan_cancelled", &loan.ID,
			fmt.Sprintf("Pengajuan pinjam %q telah dibatalkan oleh peminjam.", title), now); err != nil {
			return err
		}
		result = loan
		return nil
	})
	return result, err
}
