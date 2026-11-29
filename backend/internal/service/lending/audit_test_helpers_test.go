package lending

import (
	"context"
	"testing"

	"github.com/pustakatetangga/backend/internal/domain"
)

func assertLoanTransition(t *testing.T, events []domain.LoanEvent, actorID, fromStatus, toStatus string) {
	t.Helper()
	for _, event := range events {
		if event.ActorID == actorID && event.FromStatus != nil &&
			*event.FromStatus == fromStatus && event.ToStatus == toStatus {
			return
		}
	}
	t.Fatalf("missing loan event %s -> %s by %s", fromStatus, toStatus, actorID)
}

func assertLoanNotification(t *testing.T, service *LendingService, ctx context.Context, userID, loanID, notificationType string) {
	t.Helper()
	notifications, err := service.Notifications(ctx, userID, false)
	if err != nil {
		t.Fatalf("list notifications for %s: %v", userID, err)
	}
	for _, notification := range notifications {
		if notification.Type == notificationType && notification.LoanID != nil &&
			*notification.LoanID == loanID {
			return
		}
	}
	t.Fatalf("missing %s notification for loan %s and user %s", notificationType, loanID, userID)
}
