package lending

import (
	"context"

	"fmt"

	"github.com/pustakatetangga/backend/internal/domain"

	"github.com/pustakatetangga/backend/internal/repository"
)

func (s *LendingService) ConfirmHandover(ctx context.Context, actorID, loanID string) (domain.Loan, error) {
	var result domain.Loan
	err := s.store.WithTx(ctx, func(tx repository.Tx) error {
		loan, copy, title, err := tx.LockLoan(loanID)
		if err != nil {
			return err
		}
		if loan.Status != "approved" {
			return domain.ErrConflict
		}
		isOwner, isBorrower := copy.OwnerID == actorID, loan.BorrowerID == actorID
		if !isOwner && !isBorrower {
			return domain.ErrForbidden
		}
		now := s.now().UTC()
		if isOwner && loan.OwnerConfirmedAt == nil {
			loan.OwnerConfirmedAt = &now
		}
		if isBorrower && loan.BorrowerConfirmedAt == nil {
			loan.BorrowerConfirmedAt = &now
		}
		if loan.OwnerConfirmedAt != nil && loan.BorrowerConfirmedAt != nil {
			from := loan.Status
			due := now.AddDate(0, 0, loan.DurationDays)
			loan.Status, loan.HandedOverAt, loan.DueDate = "handed_over", &now, &due
			copy.Status, copy.HolderID = "borrowed", loan.BorrowerID
			if err := tx.SaveCopy(copy); err != nil {
				return err
			}
			if err := tx.SaveLoan(loan); err != nil {
				return err
			}
			note := fmt.Sprintf("Konfirmasi serah-terima kedua pihak lengkap. Jatuh tempo %s.", due.Format("2006-01-02"))
			if err := tx.AddLoanEvent(loan.ID, actorID, &from, "handed_over", note, now); err != nil {
				return err
			}
			for _, target := range []string{copy.OwnerID, loan.BorrowerID} {
				if err := tx.AddNotification(target, "handover_complete", &loan.ID,
					fmt.Sprintf("Serah-terima %q selesai. Jatuh tempo: %s.", title, due.Format("2006-01-02")), now); err != nil {
					return err
				}
			}
		} else {
			if err := tx.SaveLoan(loan); err != nil {
				return err
			}
			role, waiting, target := "Pemilik", "peminjam", loan.BorrowerID
			if isBorrower {
				role, waiting, target = "Peminjam", "pemilik", copy.OwnerID
			}
			note := fmt.Sprintf("%s mengonfirmasi serah-terima; menunggu konfirmasi %s.", role, waiting)
			if err := tx.AddLoanEvent(loan.ID, actorID, &loan.Status, loan.Status, note, now); err != nil {
				return err
			}
			if err := tx.AddNotification(target, "handover_partial", &loan.ID,
				fmt.Sprintf("%s sudah mengonfirmasi serah-terima %q. Silakan konfirmasi dari sisi Anda.", role, title), now); err != nil {
				return err
			}
		}
		result = loan
		return nil
	})
	return result, err
}

func (s *LendingService) RequestExtension(ctx context.Context, actorID, loanID string) (domain.Loan, error) {
	var result domain.Loan
	err := s.store.WithTx(ctx, func(tx repository.Tx) error {
		loan, copy, title, err := tx.LockLoan(loanID)
		if err != nil {
			return err
		}
		if loan.BorrowerID != actorID {
			return domain.ErrForbidden
		}
		if loan.Status != "handed_over" || loan.ExtendedCount >= 1 || loan.ExtensionRequested {
			return domain.ErrConflict
		}
		now := s.now().UTC()
		loan.ExtensionRequested = true
		if err := tx.SaveLoan(loan); err != nil {
			return err
		}
		if err := tx.AddLoanEvent(loan.ID, actorID, &loan.Status, loan.Status, "Peminjam mengajukan perpanjangan masa pinjam +7 hari.", now); err != nil {
			return err
		}
		if err := tx.AddNotification(copy.OwnerID, "extension_requested", &loan.ID,
			fmt.Sprintf("Peminjam mengajukan perpanjangan +7 hari untuk %q.", title), now); err != nil {
			return err
		}
		result = loan
		return nil
	})
	return result, err
}

func (s *LendingService) ResolveExtension(ctx context.Context, actorID, loanID string, approve bool) (domain.Loan, error) {
	var result domain.Loan
	err := s.store.WithTx(ctx, func(tx repository.Tx) error {
		loan, copy, title, err := tx.LockLoan(loanID)
		if err != nil {
			return err
		}
		if copy.OwnerID != actorID {
			return domain.ErrForbidden
		}
		if !loan.ExtensionRequested || loan.Status != "handed_over" || loan.DueDate == nil {
			return domain.ErrConflict
		}
		now := s.now().UTC()
		loan.ExtensionRequested = false
		eventNote, notificationType, message := "Pemilik menolak pengajuan perpanjangan masa pinjam.", "extension_rejected",
			fmt.Sprintf("Pengajuan perpanjangan %q tidak disetujui. Harap kembalikan sesuai jatuh tempo.", title)
		if approve {
			newDue := loan.DueDate.AddDate(0, 0, extensionDays)
			loan.DueDate, loan.ExtendedCount = &newDue, loan.ExtendedCount+1
			eventNote = fmt.Sprintf("Pemilik menyetujui perpanjangan +7 hari. Jatuh tempo baru: %s.", newDue.Format("2006-01-02"))
			notificationType = "extension_approved"
			message = fmt.Sprintf("Perpanjangan %q disetujui. Jatuh tempo baru: %s.", title, newDue.Format("2006-01-02"))
		}
		if err := tx.SaveLoan(loan); err != nil {
			return err
		}
		if err := tx.AddLoanEvent(loan.ID, actorID, &loan.Status, loan.Status, eventNote, now); err != nil {
			return err
		}
		if err := tx.AddNotification(loan.BorrowerID, notificationType, &loan.ID, message, now); err != nil {
			return err
		}
		result = loan
		return nil
	})
	return result, err
}
