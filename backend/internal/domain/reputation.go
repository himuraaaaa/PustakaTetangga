package domain

const (
	MinReputationScore = 0
	MaxReputationScore = 110
)

type ReputationTier struct {
	Name           string
	MaxActiveLoans int
}

func TierForReputation(score int) ReputationTier {
	switch {
	case score >= 100:
		return ReputationTier{Name: "Terpercaya", MaxActiveLoans: 3}
	case score >= 90:
		return ReputationTier{Name: "Baik", MaxActiveLoans: 2}
	case score >= 60:
		return ReputationTier{Name: "Perlu perhatian", MaxActiveLoans: 1}
	default:
		return ReputationTier{Name: "Berisiko", MaxActiveLoans: 0}
	}
}

func ClampReputationScore(score int) int {
	if score < MinReputationScore {
		return MinReputationScore
	}
	if score > MaxReputationScore {
		return MaxReputationScore
	}
	return score
}
