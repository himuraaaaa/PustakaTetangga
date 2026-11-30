package domain

import "testing"

func TestTierForReputation(t *testing.T) {
	tests := []struct {
		score int
		name  string
		limit int
	}{
		{score: 110, name: "Terpercaya", limit: 3},
		{score: 100, name: "Terpercaya", limit: 3},
		{score: 99, name: "Baik", limit: 2},
		{score: 90, name: "Baik", limit: 2},
		{score: 89, name: "Perlu perhatian", limit: 1},
		{score: 60, name: "Perlu perhatian", limit: 1},
		{score: 59, name: "Berisiko", limit: 0},
		{score: 0, name: "Berisiko", limit: 0},
	}
	for _, test := range tests {
		t.Run(test.name, func(t *testing.T) {
			got := TierForReputation(test.score)
			if got.Name != test.name || got.MaxActiveLoans != test.limit {
				t.Fatalf("TierForReputation(%d) = %+v, want name %q and limit %d", test.score, got, test.name, test.limit)
			}
		})
	}
}

func TestClampReputationScore(t *testing.T) {
	for _, test := range []struct{ input, want int }{{-4, 0}, {75, 75}, {112, 110}} {
		if got := ClampReputationScore(test.input); got != test.want {
			t.Errorf("ClampReputationScore(%d) = %d, want %d", test.input, got, test.want)
		}
	}
}
