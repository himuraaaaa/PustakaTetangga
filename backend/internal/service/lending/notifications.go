package lending

import (
	"context"

	"github.com/pustakatetangga/backend/internal/domain"
	"github.com/pustakatetangga/backend/internal/repository"
	"github.com/pustakatetangga/backend/internal/validation"
)

func (s *LendingService) JoinWaitlist(ctx context.Context, userID, copyID string) (domain.WaitlistEntry, error) {
	var result domain.WaitlistEntry
	err := s.store.WithTx(ctx, func(tx repository.Tx) error {
		user, err := tx.LockUser(userID)
		if err != nil {
			return err
		}
		if user.Role != domain.RoleMember && user.Role != domain.RoleAdmin {
			return domain.ErrForbidden
		}
		copy, _, err := tx.LockCopy(copyID)
		if err != nil {
			return err
		}
		if copy.OwnerID == userID || copy.Status == "available" {
			return domain.ErrConflict
		}
		result, err = tx.AddWaitlist(copyID, userID, s.now().UTC())
		return err
	})
	return result, err
}

func (s *LendingService) LeaveWaitlist(ctx context.Context, userID, copyID string) error {
	return s.store.RemoveWaitlist(ctx, copyID, userID)
}

func (s *LendingService) Waitlist(ctx context.Context, copyID string) ([]domain.WaitlistEntry, error) {
	return s.store.ListWaitlist(ctx, copyID)
}

func (s *LendingService) Notifications(ctx context.Context, userID string, unread bool) ([]domain.Notification, error) {
	return s.store.ListNotifications(ctx, userID, unread)
}

func (s *LendingService) MarkNotificationRead(ctx context.Context, userID, notificationID string, all bool) error {
	if !all && !validation.ValidID(notificationID) {
		return domain.ErrInvalid
	}
	return s.store.MarkNotificationRead(ctx, notificationID, userID, all)
}

func (s *LendingService) ReputationEvents(ctx context.Context, userID string) ([]domain.ReputationEvent, error) {
	return s.store.ListReputationEvents(ctx, userID)
}
