package lending

import (
	"context"
	"errors"
	"fmt"
	"os"
	"sync"
	"testing"
	"time"

	"github.com/google/uuid"
	"github.com/pustakatetangga/backend/internal/database"
	"github.com/pustakatetangga/backend/internal/domain"
	"github.com/pustakatetangga/backend/internal/repository/postgres"
)

func TestPostgresLoanLifecycleAndLimits(t *testing.T) {
	dsn := os.Getenv("POSTGRES_TEST_DATABASE_URL")
	if dsn == "" {
		t.Skip("set POSTGRES_TEST_DATABASE_URL to run PostgreSQL integration tests")
	}

	ctx, cancel := context.WithTimeout(context.Background(), 90*time.Second)
	defer cancel()
	db, err := database.Open(ctx, dsn)
	if err != nil {
		t.Fatalf("open PostgreSQL test database: %v", err)
	}
	t.Cleanup(func() { _ = db.Close() })

	store := postgres.NewPostgres(db)
	prefix := "integration-" + uuid.NewString()
	t.Cleanup(func() {
		cleanupCtx, cleanupCancel := context.WithTimeout(context.Background(), 15*time.Second)
		defer cleanupCancel()
		queries := []string{
			`DELETE FROM notifications
				WHERE user_id IN (SELECT id FROM users WHERE email LIKE ($1 || '-%'))
				   OR loan_id IN (SELECT l.id FROM loans l JOIN book_copies c ON c.id=l.copy_id
						JOIN books b ON b.id=c.book_id WHERE b.title=$1)`,
			`DELETE FROM reputation_events
				WHERE user_id IN (SELECT id FROM users WHERE email LIKE ($1 || '-%'))
				   OR loan_id IN (SELECT l.id FROM loans l JOIN book_copies c ON c.id=l.copy_id
						JOIN books b ON b.id=c.book_id WHERE b.title=$1)`,
			`DELETE FROM reputation_pair_cooldowns
				WHERE user_low_id IN (SELECT id FROM users WHERE email LIKE ($1 || '-%'))
				   OR user_high_id IN (SELECT id FROM users WHERE email LIKE ($1 || '-%'))
				   OR loan_id IN (SELECT l.id FROM loans l JOIN book_copies c ON c.id=l.copy_id
						JOIN books b ON b.id=c.book_id WHERE b.title=$1)`,
			`DELETE FROM loan_ratings
				WHERE rater_id IN (SELECT id FROM users WHERE email LIKE ($1 || '-%'))
				   OR ratee_id IN (SELECT id FROM users WHERE email LIKE ($1 || '-%'))
				   OR loan_id IN (SELECT l.id FROM loans l JOIN book_copies c ON c.id=l.copy_id
						JOIN books b ON b.id=c.book_id WHERE b.title=$1)`,
			`DELETE FROM loan_events
				WHERE loan_id IN (SELECT l.id FROM loans l JOIN book_copies c ON c.id=l.copy_id
					JOIN books b ON b.id=c.book_id WHERE b.title=$1)`,
			`DELETE FROM waitlists
				WHERE user_id IN (SELECT id FROM users WHERE email LIKE ($1 || '-%'))
				   OR copy_id IN (SELECT id FROM book_copies WHERE book_id=
						(SELECT id FROM books WHERE title=$1))`,
			`DELETE FROM loans WHERE copy_id IN
				(SELECT id FROM book_copies WHERE book_id=(SELECT id FROM books WHERE title=$1))`,
			`DELETE FROM book_copies WHERE book_id=(SELECT id FROM books WHERE title=$1)`,
			`DELETE FROM books WHERE title=$1`,
			`DELETE FROM categories WHERE name=$1`,
			`DELETE FROM users WHERE email LIKE ($1 || '-%')`,
		}
		for _, query := range queries {
			if _, cleanupErr := db.ExecContext(cleanupCtx, query, prefix); cleanupErr != nil {
				t.Errorf("clean up PostgreSQL integration fixture: %v", cleanupErr)
				return
			}
		}
	})
	category, err := store.CreateCategory(ctx, prefix)
	if err != nil {
		t.Fatalf("create test category: %v", err)
	}
	book, err := store.CreateBook(ctx, domain.Book{
		Title: prefix, Author: "Integration Test", CategoryID: category.ID,
		AccentHex: "#2563EB", Synopsis: "Temporary integration test record.",
	})
	if err != nil {
		t.Fatalf("create test book: %v", err)
	}

	createUser := func(role domain.UserRole, suffix string) domain.User {
		t.Helper()
		user, createErr := store.CreateUser(ctx, suffix, prefix+"-"+suffix+"@example.test",
			"integration-test-password-hash", "Test City", string(role))
		if createErr != nil {
			t.Fatalf("create test user %s: %v", suffix, createErr)
		}
		return user
	}
	owner := createUser(domain.RoleMember, "owner")
	borrower := createUser(domain.RoleMember, "borrower")
	firstWaiter := createUser(domain.RoleMember, "first-waiter")
	secondWaiter := createUser(domain.RoleMember, "second-waiter")
	competitor := createUser(domain.RoleMember, "competitor")
	capBorrower := createUser(domain.RoleMember, "cap-borrower")

	copies := make([]domain.BookCopy, 6)
	for index := range copies {
		copies[index], err = store.CreateCopy(ctx, domain.BookCopy{
			BookID: book.ID, OwnerID: owner.ID, Condition: "Baik",
			Notes: fmt.Sprintf("Temporary copy %d.", index+1),
		})
		if err != nil {
			t.Fatalf("create test copy %d: %v", index+1, err)
		}
	}

	var clockMu sync.Mutex
	now := time.Now().UTC().Truncate(time.Second)
	lending := NewLending(store)
	locationless, err := store.CreateUser(ctx, "No Location", prefix+"-no-location@example.test",
		"integration-test-password-hash", "", string(domain.RoleMember))
	if err != nil {
		t.Fatalf("create user without location: %v", err)
	}
	if _, err = lending.RequestLoan(ctx, locationless.ID, copies[0].ID, 14); !errors.Is(err, domain.ErrProfileIncomplete) {
		t.Fatalf("request loan without location error = %v, want profile incomplete", err)
	}
	lending.now = func() time.Time {
		clockMu.Lock()
		defer clockMu.Unlock()
		now = now.Add(time.Millisecond)
		return now
	}
	lowScoreBorrower := createUser(domain.RoleMember, "low-score")
	if _, err = db.ExecContext(ctx, `UPDATE users SET reputation_score=59 WHERE id=$1`, lowScoreBorrower.ID); err != nil {
		t.Fatalf("set low reputation fixture: %v", err)
	}
	if _, err = lending.RequestLoan(ctx, lowScoreBorrower.ID, copies[4].ID, 14); !errors.Is(err, domain.ErrReputationTooLow) {
		t.Fatalf("request at score 59 error = %v, want reputation too low", err)
	}
	tierBorrower := createUser(domain.RoleMember, "tier-borrower")
	if _, err = db.ExecContext(ctx, `UPDATE users SET reputation_score=89 WHERE id=$1`, tierBorrower.ID); err != nil {
		t.Fatalf("set lower tier fixture: %v", err)
	}
	tierLoan, err := lending.RequestLoan(ctx, tierBorrower.ID, copies[2].ID, 14)
	if err != nil {
		t.Fatalf("request first loan at score 89: %v", err)
	}
	if _, err = lending.RequestLoan(ctx, tierBorrower.ID, copies[3].ID, 14); !errors.Is(err, domain.ErrLoanLimit) {
		t.Fatalf("request second loan at score 89 error = %v, want tier loan limit", err)
	}
	if _, err = lending.CancelLoan(ctx, tierBorrower.ID, tierLoan.ID); err != nil {
		t.Fatalf("cancel tier-limit fixture: %v", err)
	}

	loan, err := lending.RequestLoan(ctx, borrower.ID, copies[0].ID, 14)
	if err != nil {
		t.Fatalf("request loan: %v", err)
	}
	if _, err = lending.ApproveLoan(ctx, owner.ID, loan.ID); err != nil {
		t.Fatalf("approve loan: %v", err)
	}
	loan, err = lending.ConfirmHandover(ctx, owner.ID, loan.ID)
	if err != nil {
		t.Fatalf("owner handover confirmation: %v", err)
	}
	if loan.DueDate != nil {
		t.Fatal("due date was set before borrower confirmed handover")
	}
	loan, err = lending.ConfirmHandover(ctx, borrower.ID, loan.ID)
	if err != nil {
		t.Fatalf("borrower handover confirmation: %v", err)
	}
	if loan.DueDate == nil || loan.HandedOverAt == nil ||
		!loan.DueDate.Equal(loan.HandedOverAt.Add(14*24*time.Hour)) {
		t.Fatalf("due date = %v, handed over at %v; want 14 days after confirmation",
			loan.DueDate, loan.HandedOverAt)
	}

	if _, err = lending.JoinWaitlist(ctx, firstWaiter.ID, copies[0].ID); err != nil {
		t.Fatalf("first waiter joins: %v", err)
	}
	if _, err = lending.JoinWaitlist(ctx, secondWaiter.ID, copies[0].ID); err != nil {
		t.Fatalf("second waiter joins: %v", err)
	}
	baseDueDate := *loan.DueDate
	if _, err = lending.RequestExtension(ctx, borrower.ID, loan.ID); err != nil {
		t.Fatalf("request extension: %v", err)
	}
	loan, err = lending.ResolveExtension(ctx, owner.ID, loan.ID, true)
	if err != nil {
		t.Fatalf("approve extension: %v", err)
	}
	if loan.DueDate == nil || !loan.DueDate.Equal(baseDueDate.Add(7*24*time.Hour)) {
		t.Fatalf("extended due date = %v, want %v", loan.DueDate, baseDueDate.Add(7*24*time.Hour))
	}
	if _, err = lending.RequestExtension(ctx, borrower.ID, loan.ID); !errors.Is(err, domain.ErrConflict) {
		t.Fatalf("second extension error = %v, want conflict", err)
	}

	loan, err = lending.ReturnLoan(ctx, owner.ID, loan.ID)
	if err != nil {
		t.Fatalf("return loan: %v", err)
	}
	if loan.Status != "returned" {
		t.Fatalf("returned loan status = %q, want returned", loan.Status)
	}
	loan, err = lending.RateLoan(ctx, owner.ID, loan.ID, 5)
	if err != nil || loan.OwnerRating == nil || *loan.OwnerRating != 5 {
		t.Fatalf("owner rating result = %+v, error = %v", loan.OwnerRating, err)
	}
	if _, err = lending.RateLoan(ctx, owner.ID, loan.ID, 4); !errors.Is(err, domain.ErrConflict) {
		t.Fatalf("duplicate owner rating error = %v, want conflict", err)
	}
	ratedBorrower, err := store.GetUser(ctx, borrower.ID)
	if err != nil || ratedBorrower.ReputationScore != 103 {
		t.Fatalf("score after clean return and 5-star rating = %d, error = %v; want 103", ratedBorrower.ReputationScore, err)
	}
	assertNotification := func(userID, notificationType string, want bool) {
		t.Helper()
		notifications, notificationErr := lending.Notifications(ctx, userID, false)
		if notificationErr != nil {
			t.Fatalf("list notifications: %v", notificationErr)
		}
		found := false
		for _, notification := range notifications {
			if notification.Type == notificationType {
				found = true
				break
			}
		}
		if found != want {
			t.Fatalf("notification %q for user %s = %t, want %t",
				notificationType, userID, found, want)
		}
	}
	assertNotification(firstWaiter.ID, "waitlist_available", true)
	assertNotification(secondWaiter.ID, "waitlist_available", false)

	reputationEvents, err := lending.ReputationEvents(ctx, borrower.ID)
	if err != nil {
		t.Fatalf("list reputation events: %v", err)
	}
	foundOnTimeReputation := false
	for _, event := range reputationEvents {
		if event.LoanID != nil && *event.LoanID == loan.ID && event.Delta == 2 {
			foundOnTimeReputation = true
		}
	}
	if !foundOnTimeReputation {
		t.Fatal("on-time return did not record a +2 reputation event")
	}
	repeatPairLoan, err := lending.RequestLoan(ctx, borrower.ID, copies[0].ID, 14)
	if err != nil {
		t.Fatalf("request repeat-pair loan: %v", err)
	}
	if _, err = lending.ApproveLoan(ctx, owner.ID, repeatPairLoan.ID); err != nil {
		t.Fatalf("approve repeat-pair loan: %v", err)
	}
	if _, err = lending.ConfirmHandover(ctx, owner.ID, repeatPairLoan.ID); err != nil {
		t.Fatalf("owner confirms repeat-pair handover: %v", err)
	}
	if _, err = lending.ConfirmHandover(ctx, borrower.ID, repeatPairLoan.ID); err != nil {
		t.Fatalf("borrower confirms repeat-pair handover: %v", err)
	}
	if _, err = lending.ReturnLoan(ctx, owner.ID, repeatPairLoan.ID); err != nil {
		t.Fatalf("return repeat-pair loan: %v", err)
	}
	ratedBorrower, err = store.GetUser(ctx, borrower.ID)
	if err != nil || ratedBorrower.ReputationScore != 103 {
		t.Fatalf("score after repeat-pair clean loan = %d, error = %v; want unchanged at 103", ratedBorrower.ReputationScore, err)
	}
	cancelApproved, err := lending.RequestLoan(ctx, borrower.ID, copies[0].ID, 14)
	if err != nil {
		t.Fatalf("request approved-cancel fixture: %v", err)
	}
	if _, err = lending.ApproveLoan(ctx, owner.ID, cancelApproved.ID); err != nil {
		t.Fatalf("approve cancellation fixture: %v", err)
	}
	if _, err = lending.CancelLoan(ctx, borrower.ID, cancelApproved.ID); err != nil {
		t.Fatalf("cancel approved loan: %v", err)
	}
	ratedBorrower, err = store.GetUser(ctx, borrower.ID)
	if err != nil || ratedBorrower.ReputationScore != 100 {
		t.Fatalf("score after approved cancellation = %d, error = %v; want 100", ratedBorrower.ReputationScore, err)
	}

	rejected, err := lending.RequestLoan(ctx, borrower.ID, copies[0].ID, 14)
	if err != nil {
		t.Fatalf("request loan for rejection: %v", err)
	}
	rejected, err = lending.RejectLoan(ctx, owner.ID, rejected.ID, "Fixture rejection.")
	if err != nil || rejected.Status != "rejected" || rejected.RejectReason == nil ||
		*rejected.RejectReason != "Fixture rejection." {
		t.Fatalf("rejected loan = %+v, error = %v", rejected, err)
	}
	_, rejectedEvents, err := lending.Loan(ctx, borrower.ID, rejected.ID)
	if err != nil {
		t.Fatalf("read rejected loan events: %v", err)
	}
	assertLoanTransition(t, rejectedEvents, owner.ID, "requested", "rejected")
	assertLoanNotification(t, lending, ctx, borrower.ID, rejected.ID, "loan_rejected")

	cancelled, err := lending.RequestLoan(ctx, borrower.ID, copies[0].ID, 14)
	if err != nil {
		t.Fatalf("request loan for cancellation: %v", err)
	}
	cancelled, err = lending.CancelLoan(ctx, borrower.ID, cancelled.ID)
	if err != nil || cancelled.Status != "cancelled" {
		t.Fatalf("cancelled loan status = %q, error = %v", cancelled.Status, err)
	}
	_, cancelledEvents, err := lending.Loan(ctx, borrower.ID, cancelled.ID)
	if err != nil {
		t.Fatalf("read cancelled loan events: %v", err)
	}
	assertLoanTransition(t, cancelledEvents, borrower.ID, "requested", "cancelled")
	assertLoanNotification(t, lending, ctx, owner.ID, cancelled.ID, "loan_cancelled")

	type requestResult struct {
		loan domain.Loan
		err  error
	}
	results := make(chan requestResult, 2)
	var requests sync.WaitGroup
	for _, userID := range []string{firstWaiter.ID, competitor.ID} {
		requests.Add(1)
		go func(id string) {
			defer requests.Done()
			created, requestErr := lending.RequestLoan(ctx, id, copies[1].ID, 14)
			results <- requestResult{loan: created, err: requestErr}
		}(userID)
	}
	requests.Wait()
	close(results)
	var winner *domain.Loan
	conflicts := 0
	for result := range results {
		switch {
		case result.err == nil:
			winner = &result.loan
		case errors.Is(result.err, domain.ErrConflict):
			conflicts++
		default:
			t.Fatalf("concurrent request failed unexpectedly: %v", result.err)
		}
	}
	if winner == nil || conflicts != 1 {
		t.Fatalf("concurrent requests: winner=%v conflicts=%d, want one winner and one conflict",
			winner != nil, conflicts)
	}
	if _, err = lending.CancelLoan(ctx, winner.BorrowerID, winner.ID); err != nil {
		t.Fatalf("cancel winning concurrent request: %v", err)
	}

	activeLoans := make([]domain.Loan, 0, 3)
	for _, copy := range copies[2:5] {
		created, requestErr := lending.RequestLoan(ctx, capBorrower.ID, copy.ID, 14)
		if requestErr != nil {
			t.Fatalf("create active loan within limit: %v", requestErr)
		}
		activeLoans = append(activeLoans, created)
	}
	if _, err = lending.RequestLoan(ctx, capBorrower.ID, copies[5].ID, 14); !errors.Is(err, domain.ErrConflict) {
		t.Fatalf("fourth active loan error = %v, want conflict", err)
	}
	for _, active := range activeLoans {
		if _, err = lending.CancelLoan(ctx, capBorrower.ID, active.ID); err != nil {
			t.Fatalf("cancel loan-limit fixture: %v", err)
		}
	}

	makeHandedOverLoan := func(borrowerID, copyID string) domain.Loan {
		t.Helper()
		created, createErr := lending.RequestLoan(ctx, borrowerID, copyID, 14)
		if createErr != nil {
			t.Fatalf("request loan for scheduler test: %v", createErr)
		}
		if _, createErr = lending.ApproveLoan(ctx, owner.ID, created.ID); createErr != nil {
			t.Fatalf("approve loan for scheduler test: %v", createErr)
		}
		if _, createErr = lending.ConfirmHandover(ctx, owner.ID, created.ID); createErr != nil {
			t.Fatalf("owner handover confirmation for scheduler test: %v", createErr)
		}
		handedOver, createErr := lending.ConfirmHandover(ctx, borrowerID, created.ID)
		if createErr != nil {
			t.Fatalf("borrower handover confirmation for scheduler test: %v", createErr)
		}
		return handedOver
	}
	deniedExtensionLoan := makeHandedOverLoan(capBorrower.ID, copies[4].ID)
	if _, err = lending.RequestExtension(ctx, capBorrower.ID, deniedExtensionLoan.ID); err != nil {
		t.Fatalf("request extension for rejection: %v", err)
	}
	deniedExtension, err := lending.ResolveExtension(ctx, owner.ID, deniedExtensionLoan.ID, false)
	if err != nil {
		t.Fatalf("reject extension: %v", err)
	}
	if deniedExtension.DueDate == nil || deniedExtensionLoan.DueDate == nil ||
		!deniedExtension.DueDate.Equal(*deniedExtensionLoan.DueDate) ||
		deniedExtension.ExtensionRequested || deniedExtension.ExtendedCount != 0 {
		t.Fatalf("rejected extension changed loan state: %+v", deniedExtension)
	}
	overdueLoan := makeHandedOverLoan(borrower.ID, copies[2].ID)
	dueSoonLoan := makeHandedOverLoan(competitor.ID, copies[3].ID)
	clockMu.Lock()
	schedulerNow := time.Now().UTC().Truncate(time.Second)
	now = schedulerNow
	clockMu.Unlock()
	for _, scheduled := range []struct {
		loanID string
		dueAt  time.Time
	}{
		{loanID: overdueLoan.ID, dueAt: schedulerNow.Add(-26 * time.Hour)},
		{loanID: dueSoonLoan.ID, dueAt: schedulerNow.Add(24 * time.Hour)},
	} {
		if _, err = db.ExecContext(ctx, `UPDATE loans SET due_date=$2 WHERE id=$1`,
			scheduled.loanID, scheduled.dueAt); err != nil {
			t.Fatalf("set scheduler fixture due date: %v", err)
		}
	}

	jobResult, err := lending.RunOverdue(ctx)
	if err != nil {
		t.Fatalf("run overdue scheduler: %v", err)
	}
	if jobResult["overdue_transitioned"] != 1 || jobResult["reminders_sent"] != 1 {
		t.Fatalf("scheduler result = %v, want one overdue transition and one reminder", jobResult)
	}
	overdue, overdueEvents, err := lending.Loan(ctx, borrower.ID, overdueLoan.ID)
	if err != nil {
		t.Fatalf("read overdue loan: %v", err)
	}
	if overdue.Status != "overdue" {
		t.Fatalf("overdue loan status = %q, want overdue", overdue.Status)
	}
	foundOverdueEvent := false
	for _, event := range overdueEvents {
		if event.ActorID == "system_cron" && event.FromStatus != nil &&
			*event.FromStatus == "handed_over" && event.ToStatus == "overdue" {
			foundOverdueEvent = true
			break
		}
	}
	if !foundOverdueEvent {
		t.Fatal("scheduler did not record the overdue transition event")
	}
	assertLoanNotificationCount := func(userID, notificationType, loanID string, want int) {
		t.Helper()
		notifications, notificationErr := lending.Notifications(ctx, userID, false)
		if notificationErr != nil {
			t.Fatalf("list notifications: %v", notificationErr)
		}
		count := 0
		for _, notification := range notifications {
			if notification.Type == notificationType && notification.LoanID != nil &&
				*notification.LoanID == loanID {
				count++
			}
		}
		if count != want {
			t.Fatalf("notification %q for loan %s = %d, want %d",
				notificationType, loanID, count, want)
		}
	}
	assertLoanNotificationCount(borrower.ID, "overdue_alert", overdueLoan.ID, 1)
	assertLoanNotificationCount(owner.ID, "overdue_alert", overdueLoan.ID, 1)
	assertLoanNotificationCount(competitor.ID, "due_soon", dueSoonLoan.ID, 1)
	assertLoanNotificationCount(owner.ID, "due_soon", dueSoonLoan.ID, 0)

	repeatedResult, err := lending.RunOverdue(ctx)
	if err != nil {
		t.Fatalf("rerun overdue scheduler: %v", err)
	}
	if repeatedResult["overdue_transitioned"] != 0 || repeatedResult["reminders_sent"] != 0 {
		t.Fatalf("repeated scheduler result = %v, want no duplicate transition or reminder", repeatedResult)
	}
	assertLoanNotificationCount(competitor.ID, "due_soon", dueSoonLoan.ID, 1)

	lateReturn, err := lending.ReturnLoan(ctx, owner.ID, overdueLoan.ID)
	if err != nil {
		t.Fatalf("return overdue loan: %v", err)
	}
	if lateReturn.Status != "returned" {
		t.Fatalf("late-return loan status = %q, want returned", lateReturn.Status)
	}
	lateReputationEvents, err := lending.ReputationEvents(ctx, borrower.ID)
	if err != nil {
		t.Fatalf("list late-return reputation events: %v", err)
	}
	foundLatePenalty := false
	for _, event := range lateReputationEvents {
		if event.LoanID != nil && *event.LoanID == overdueLoan.ID && event.Delta == -7 {
			foundLatePenalty = true
			break
		}
	}
	if !foundLatePenalty {
		t.Fatal("late return did not record the expected -7 reputation event")
	}

	ghostBorrower := createUser(domain.RoleMember, "ghost-borrower")
	ghostLoan, err := lending.RequestLoan(ctx, ghostBorrower.ID, copies[5].ID, 14)
	if err != nil {
		t.Fatalf("request ghosting fixture: %v", err)
	}
	if _, err = lending.ApproveLoan(ctx, owner.ID, ghostLoan.ID); err != nil {
		t.Fatalf("approve ghosting fixture: %v", err)
	}
	if _, err = lending.ConfirmHandover(ctx, owner.ID, ghostLoan.ID); err != nil {
		t.Fatalf("owner confirms ghosting fixture: %v", err)
	}
	lending.now = func() time.Time { return schedulerNow.Add(49 * time.Hour) }
	ghostResult, err := lending.RunOverdue(ctx)
	if err != nil {
		t.Fatalf("run scheduler for ghost penalty: %v", err)
	}
	if ghostResult["ghost_penalties"] != 1 {
		t.Fatalf("ghost penalty result = %v, want one missing-party penalty", ghostResult)
	}
	ghostedUser, err := store.GetUser(ctx, ghostBorrower.ID)
	if err != nil || ghostedUser.ReputationScore != 99 {
		t.Fatalf("ghosted borrower score = %d, error = %v; want 99", ghostedUser.ReputationScore, err)
	}
	repeatedGhostResult, err := lending.RunOverdue(ctx)
	if err != nil {
		t.Fatalf("rerun scheduler for ghost penalty: %v", err)
	}
	if repeatedGhostResult["ghost_penalties"] != 0 {
		t.Fatalf("repeated ghost penalty result = %v, want no duplicate penalty", repeatedGhostResult)
	}
}
