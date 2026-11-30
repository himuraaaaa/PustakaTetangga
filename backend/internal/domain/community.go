package domain

import "time"

type LoanEvent struct {
	ID         string    `json:"id"`
	LoanID     string    `json:"loan_id"`
	ActorID    string    `json:"actor_id"`
	FromStatus *string   `json:"from_status"`
	ToStatus   string    `json:"to_status"`
	Note       string    `json:"note"`
	CreatedAt  time.Time `json:"created_at"`
}

type WaitlistEntry struct {
	ID         string     `json:"id"`
	CopyID     string     `json:"copy_id"`
	UserID     string     `json:"user_id"`
	CreatedAt  time.Time  `json:"created_at"`
	NotifiedAt *time.Time `json:"notified_at"`
}

type ReputationEvent struct {
	ID             string    `json:"id"`
	UserID         string    `json:"user_id"`
	LoanID         *string   `json:"loan_id"`
	CounterpartyID *string   `json:"counterparty_id"`
	EventType      string    `json:"event_type"`
	Delta          int       `json:"delta"`
	ScoreBefore    *int      `json:"score_before"`
	ScoreAfter     *int      `json:"score_after"`
	PairCounted    bool      `json:"pair_counted"`
	Reason         string    `json:"reason"`
	CreatedAt      time.Time `json:"created_at"`
}

type Notification struct {
	ID        string     `json:"id"`
	UserID    string     `json:"user_id"`
	Type      string     `json:"type"`
	LoanID    *string    `json:"loan_id"`
	Message   string     `json:"message"`
	ReadAt    *time.Time `json:"read_at"`
	CreatedAt time.Time  `json:"created_at"`
}
