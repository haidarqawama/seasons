// Package repository berisi akses database per entity. Semua query dikumpulkan
// di sini agar implementasi storage (SQLite sekarang, Postgres kelak) mudah
// ditukar tanpa mengubah handler.
package repository

import "errors"

// ErrNotFound dikembalikan saat baris yang diminta tidak ada.
var ErrNotFound = errors.New("data tidak ditemukan")
