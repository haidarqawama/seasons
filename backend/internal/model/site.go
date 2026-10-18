// Package model berisi entity yang dipakai lintas layer (repository, handler).
package model

import "time"

// SiteSetting adalah pasangan key-value konten landing page.
type SiteSetting struct {
	Key   string `json:"key"`
	Value string `json:"value"`
}

// SiteSettingSeed dipakai seed data sebagai pasangan key-value sederhana.
type SiteSettingSeed struct {
	Key   string
	Value string
}

// AdminUser adalah akun untuk dashboard admin.
type AdminUser struct {
	ID           int64     `json:"id"`
	Username     string    `json:"username"`
	PasswordHash string    `json:"-"`
	CreatedAt    time.Time `json:"created_at"`
}
