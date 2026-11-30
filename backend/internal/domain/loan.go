package domain

import "time"

type Loan struct {
	ID                  string     `json:"id"`
	CopyID              string     `json:"copy_id"`
	BorrowerID          string     `json:"borrower_id"`
	Status              string     `json:"status"`
	DurationDays        int        `json:"duration_days"`
	RequestedAt         time.Time  `json:"requested_at"`
	ApprovedAt          *time.Time `json:"approved_at"`
	OwnerConfirmedAt    *time.Time `json:"owner_confirmed_at"`
	BorrowerConfirmedAt *time.Time `json:"borrower_confirmed_at"`
	HandedOverAt        *time.Time `json:"handed_over_at"`
	DueDate             *time.Time `json:"due_date"`
	ReturnedAt          *time.Time `json:"returned_at"`
	ExtendedCount       int        `json:"extended_count"`
	ExtensionRequested  bool       `json:"extension_requested"`
	RejectReason        *string    `json:"reject_reason"`
	OwnerRating         *int       `json:"owner_rating"`
}
