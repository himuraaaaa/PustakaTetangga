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
		{name: "returned before due", now: due.Add(-time.Hour), wantLate: 0, wantDelta: 2},
		{name: "returned at due", now: due, wantLate: 0, wantDelta: 2},
		{name: "one minute late", now: due.Add(time.Minute), wantLate: 1, wantDelta: -6},
		{name: "more than one day late", now: due.Add(25 * time.Hour), wantLate: 2, wantDelta: -7},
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
