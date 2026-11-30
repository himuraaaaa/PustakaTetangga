package lending

import (
	"testing"
	"time"
)

func TestReputationDelta(t *testing.T) {
	due := time.Date(2026, 11, 29, 10, 0, 0, 0, time.UTC)
	tests := []struct {
		name      string
		now       time.Time
		wantLate  int
		wantDelta int
	}{
		{name: "returned before due", now: due.Add(-time.Hour), wantLate: 0, wantDelta: 0},
		{name: "returned at due", now: due, wantLate: 0, wantDelta: 0},
		{name: "one minute late", now: due.Add(time.Minute), wantLate: 1, wantDelta: -6},
		{name: "more than one day late", now: due.Add(25 * time.Hour), wantLate: 2, wantDelta: -7},
		{name: "late penalty is capped", now: due.Add(20 * 24 * time.Hour), wantLate: 20, wantDelta: -15},
	}

	for _, test := range tests {
		t.Run(test.name, func(t *testing.T) {
			late, delta := reputationDelta(test.now, &due)
			if late != test.wantLate || delta != test.wantDelta {
				t.Fatalf("reputationDelta() = (%d, %d), want (%d, %d)", late, delta, test.wantLate, test.wantDelta)
			}
		})
	}
}

func TestCreditScoreRewardAndRecoveryRules(t *testing.T) {
	for _, test := range []struct {
		name       string
		score      int
		cleanCount int
		wantDelta  int
	}{
		{name: "below 100 earns two", score: 99, cleanCount: 20, wantDelta: 2},
		{name: "first high score clean return", score: 100, cleanCount: 0, wantDelta: 0},
		{name: "second high score clean return", score: 104, cleanCount: 1, wantDelta: 0},
		{name: "third high score clean return", score: 105, cleanCount: 2, wantDelta: 1},
	} {
		t.Run(test.name, func(t *testing.T) {
			delta, _ := cleanReturnRewardFor(test.score, test.cleanCount)
			if delta != test.wantDelta {
				t.Fatalf("clean return delta = %d, want %d", delta, test.wantDelta)
			}
		})
	}

	for _, test := range []struct{ rating, want int }{{1, -3}, {2, -3}, {3, 0}, {4, 1}, {5, 1}} {
		if got := ownerRatingDelta(test.rating); got != test.want {
			t.Errorf("ownerRatingDelta(%d) = %d, want %d", test.rating, got, test.want)
		}
	}
	for _, test := range []struct{ proposed, earned, want int }{
		{2, 0, 2}, {2, 3, 1}, {2, 4, 0}, {-3, 0, -3},
	} {
		if got := capDailyRecovery(test.proposed, test.earned); got != test.want {
			t.Errorf("capDailyRecovery(%d, %d) = %d, want %d", test.proposed, test.earned, got, test.want)
		}
	}
}
