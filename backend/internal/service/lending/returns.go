package lending

import (
	"context"

	"errors"

	"fmt"

	"math"

	"time"

	"github.com/pustakatetangga/backend/internal/domain"

	"github.com/pustakatetangga/backend/internal/repository"
)

func (s *LendingService) ReturnLoan(ctx context.Context, actorID, loanID string) (domain.Loan, error) {
	var result domain.Loan
	err := s.store.WithTx(ctx, func(tx repository.Tx) error {
		loan, copy, title, err := tx.LockLoan(loanID)
		if err != nil {
			return err
		}
		if copy.OwnerID != actorID {
			return domain.ErrForbidden
		}
		if loan.Status != "handed_over" && loan.Status != "overdue" {
			return domain.ErrConflict
		}
		now := s.now().UTC()
		lateDays, _ := reputationDelta(now, loan.DueDate)
		user, err := tx.LockUser(loan.BorrowerID)
		if err != nil {
			return err
		}
		eventType := "clean_return"
		var proposedDelta int
		var reason string
		if lateDays > 0 {
			eventType = "late_return"
			proposedDelta = reputationDeltaForReturn(lateDays)
			reason = fmt.Sprintf("Dikembalikan terlambat %d hari (%s).", lateDays, title)
		} else {
			proposedDelta, reason, err = cleanReturnReward(tx, user)
			if err != nil {
				return err
			}
			reason = fmt.Sprintf("%s (%s)", reason, title)
		}
		from := loan.Status
		loan.Status, loan.ReturnedAt = "returned", &now
		copy.Status, copy.HolderID = "available", copy.OwnerID
		if err := tx.SaveLoan(loan); err != nil {
			return err
		}
		if err := tx.SaveCopy(copy); err != nil {
			return err
		}
		if err := tx.AddLoanEvent(loan.ID, actorID, &from, "returned", reason, now); err != nil {
			return err
		}
		reputationEvent, err := applyReputationChange(
			tx, user, copy.OwnerID, loan.ID, eventType, reason, proposedDelta, lateDays == 0, now,
		)
		if err != nil {
			return err
		}
		if err := tx.AddNotification(loan.BorrowerID, "loan_returned", &loan.ID,
			fmt.Sprintf("Pengembalian %q dikonfirmasi. Perubahan reputasi: %s.", title, signedPoints(reputationEvent.Delta)), now); err != nil {
			return err
		}
		waiter, err := tx.FirstUnnotifiedWaiter(copy.ID)
		if err != nil && !errors.Is(err, domain.ErrNotFound) {
			return err
		}
		if err == nil {
			if err := tx.MarkWaiterNotified(waiter.ID, now); err != nil {
				return err
			}
			if err := tx.AddNotification(waiter.UserID, "waitlist_available", nil,
				fmt.Sprintf("Buku %q yang kamu tunggu sudah tersedia kembali.", title), now); err != nil {
				return err
			}
		}
		result = loan
		return nil
	})
	return result, err
}

func (s *LendingService) RunOverdue(ctx context.Context) (map[string]int, error) {
	now := s.now().UTC()
	result := map[string]int{"overdue_transitioned": 0, "reminders_sent": 0, "ghost_penalties": 0}
	err := s.store.WithTx(ctx, func(tx repository.Tx) error {
		loans, err := tx.OverdueLoans(now)
		if err != nil {
			return err
		}
		for _, candidate := range loans {
			loan, copy, title, err := tx.LockLoan(candidate.ID)
			if err != nil {
				return err
			}
			if loan.Status != "handed_over" {
				continue
			}
			late := int(math.Ceil(now.Sub(*loan.DueDate).Hours() / 24))
			if late < 1 {
				late = 1
			}
			from := loan.Status
			loan.Status = "overdue"
			if err := tx.SaveLoan(loan); err != nil {
				return err
			}
			if err := tx.AddLoanEvent(loan.ID, "system_cron", &from, "overdue",
				fmt.Sprintf("Scheduler mendeteksi keterlambatan (%d hari).", late), now); err != nil {
				return err
			}
			if err := tx.AddNotification(loan.BorrowerID, "overdue_alert", &loan.ID,
				fmt.Sprintf("Jatuh tempo %q telah terlewat %d hari. Segera kembalikan.", title, late), now); err != nil {
				return err
			}
			if err := tx.AddNotification(copy.OwnerID, "overdue_alert", &loan.ID,
				fmt.Sprintf("Pinjaman %q melewati jatuh tempo (%d hari).", title, late), now); err != nil {
				return err
			}
			result["overdue_transitioned"]++
		}
		soon, err := tx.DueSoonLoans(now, now.Add(48*time.Hour))
		if err != nil {
			return err
		}
		for _, loan := range soon {
			loan, _, title, err := tx.LockLoan(loan.ID)
			if err != nil {
				return err
			}
			if loan.Status != "handed_over" || loan.DueDate == nil {
				continue
			}
			sent, err := tx.HasDueSoonNotification(loan.ID, now.Truncate(24*time.Hour))
			if err != nil {
				return err
			}
			if sent {
				continue
			}
			if err := tx.AddNotification(loan.BorrowerID, "due_soon", &loan.ID,
				fmt.Sprintf("Pengingat: Masa pinjam %q akan berakhir pada %s.", title, loan.DueDate.Format("2006-01-02")), now); err != nil {
				return err
			}
			result["reminders_sent"]++
		}
		ghostLoanIDs, err := tx.UnconfirmedHandoverLoans(now.Add(-48 * time.Hour))
		if err != nil {
			return err
		}
		for _, loanID := range ghostLoanIDs {
			loan, copy, title, err := tx.LockLoan(loanID)
			if err != nil {
				return err
			}
			if loan.Status != "approved" || loan.ApprovedAt == nil ||
				loan.ApprovedAt.After(now.Add(-48*time.Hour)) {
				continue
			}
			participants := []struct {
				userID       string
				counterparty string
				confirmed    bool
			}{
				{userID: loan.BorrowerID, counterparty: copy.OwnerID, confirmed: loan.BorrowerConfirmedAt != nil},
				{userID: copy.OwnerID, counterparty: loan.BorrowerID, confirmed: loan.OwnerConfirmedAt != nil},
			}
			for _, participant := range participants {
				if participant.confirmed {
					continue
				}
				hasEvent, err := tx.HasReputationEvent(participant.userID, loan.ID, "handover_ghost")
				if err != nil {
					return err
				}
				if hasEvent {
					continue
				}
				user, err := tx.LockUser(participant.userID)
				if err != nil {
					return err
				}
				event, err := applyReputationChange(
					tx, user, participant.counterparty, loan.ID, "handover_ghost",
					fmt.Sprintf("Tidak mengonfirmasi serah-terima %q dalam 48 jam.", title), -1, false, now,
				)
				if err != nil {
					return err
				}
				if err := tx.AddLoanEvent(loan.ID, "system_cron", &loan.Status, loan.Status,
					fmt.Sprintf("Pengingat 48 jam: reputasi %s berkurang %s karena belum mengonfirmasi.", participant.userID, signedPoints(event.Delta)), now); err != nil {
					return err
				}
				if err := tx.AddNotification(participant.userID, "reputation_changed", &loan.ID,
					fmt.Sprintf("Kamu belum mengonfirmasi serah-terima %q dalam 48 jam. Reputasi berubah %s.", title, signedPoints(event.Delta)), now); err != nil {
					return err
				}
				result["ghost_penalties"]++
			}
		}
		return nil
	})
	return result, err
}

func reputationDelta(now time.Time, dueDate *time.Time) (int, int) {
	if dueDate == nil || !now.After(*dueDate) {
		return 0, 0
	}
	lateDays := int(math.Ceil(now.Sub(*dueDate).Hours() / 24))
	return lateDays, reputationDeltaForReturn(lateDays)
}
