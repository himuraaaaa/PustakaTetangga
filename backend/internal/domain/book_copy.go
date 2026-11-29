package domain

import "time"

type BookCopy struct {
	ID        string    `json:"id"`
	BookID    string    `json:"book_id"`
	OwnerID   string    `json:"owner_id"`
	HolderID  string    `json:"holder_id"`
	Condition string    `json:"condition"`
	Status    string    `json:"status"`
	Notes     string    `json:"notes,omitempty"`
	CreatedAt time.Time `json:"created_at,omitempty"`
}
