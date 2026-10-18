package model

import "time"

// MenuCategory adalah kelompok menu (mis. "Black Series").
type MenuCategory struct {
	ID        int64     `json:"id"`
	Name      string    `json:"name"`
	Slug      string    `json:"slug"`
	SortOrder int       `json:"sort_order"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}

// MenuItem adalah satu item menu dengan harga dalam Rupiah (integer).
type MenuItem struct {
	ID            int64     `json:"id"`
	CategoryID    int64     `json:"category_id"`
	Name          string    `json:"name"`
	Description   string    `json:"description"`
	Price         int       `json:"price"`
	ImagePath     string    `json:"image_path"`
	IsRecommended bool      `json:"is_recommended"`
	IsAvailable   bool      `json:"is_available"`
	SortOrder     int       `json:"sort_order"`
	CreatedAt     time.Time `json:"created_at"`
	UpdatedAt     time.Time `json:"updated_at"`
}

// MenuGroup adalah kategori beserta item-itemnya, bentuk response endpoint menu.
type MenuGroup struct {
	MenuCategory
	Items []MenuItem `json:"items"`
}
