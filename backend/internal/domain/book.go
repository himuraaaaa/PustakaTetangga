package domain

import "time"

type Book struct {
	ID         string    `json:"id"`
	ISBN       string    `json:"isbn"`
	Title      string    `json:"title"`
	Author     string    `json:"author"`
	CoverURL   *string   `json:"cover_url"`
	AccentHex  string    `json:"accent_hex"`
	Synopsis   string    `json:"synopsis"`
	CategoryID string    `json:"category_id"`
	CreatedAt  time.Time `json:"created_at,omitempty"`
}
