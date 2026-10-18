package model

import "time"

// Review adalah ulasan tamu yang tampil di landing page.
type Review struct {
	ID          int64     `json:"id"`
	Author      string    `json:"author"`
	Body        string    `json:"body"`
	Rating      int       `json:"rating"`
	Source      string    `json:"source"`
	IsPublished bool      `json:"is_published"`
	SortOrder   int       `json:"sort_order"`
	CreatedAt   time.Time `json:"created_at"`
}
