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
		lateDays, delta := reputationDelta(now, loan.DueDate)
		reason := fmt.Sprintf("Dikembalikan tepat waktu (%s)", title)
		if lateDays > 0 {
			reason = fmt.Sprintf("Dikembalikan terlambat %d hari (%s)", lateDays, title)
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
		if err := tx.AdjustReputation(loan.BorrowerID, delta); err != nil {
			return err
		}
		if err := tx.AddReputationEvent(loan.BorrowerID, loan.ID, delta, reason, now); err != nil {
			return err
		}
		if err := tx.AddNotification(loan.BorrowerID, "loan_returned", &loan.ID,
			fmt.Sprintf("Pengembalian %q dikonfirmasi. Reputasi Anda %+d.", title, delta), now); err != nil {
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
	result := map[string]int{"overdue_transitioned": 0, "reminders_sent": 0}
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
		return nil
	})
	return result, err
}

func reputationDelta(now time.Time, dueDate *time.Time) (int, int) {
	if dueDate == nil || !now.After(*dueDate) {
		return 0, 2
	}
	lateDays := int(math.Ceil(now.Sub(*dueDate).Hours() / 24))
	return lateDays, -5 - lateDays
}
