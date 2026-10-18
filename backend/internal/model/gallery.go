package model

import "time"

// Gallery adalah satu foto galeri landing page.
type Gallery struct {
	ID        int64     `json:"id"`
	ImagePath string    `json:"image_path"`
	Label     string    `json:"label"`
	SortOrder int       `json:"sort_order"`
	CreatedAt time.Time `json:"created_at"`
}
