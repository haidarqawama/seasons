package repository

import (
	"context"
	"database/sql"
	"fmt"

	"seasonscoffee/backend/internal/model"
)

// SiteRepository mengelola tabel site_settings.
type SiteRepository struct {
	db *sql.DB
}

// NewSiteRepository membuat repository site settings.
func NewSiteRepository(db *sql.DB) *SiteRepository {
	return &SiteRepository{db: db}
}

// All mengembalikan semua setting sebagai objek key-value.
func (r *SiteRepository) All(ctx context.Context) (map[string]string, error) {
	rows, err := r.db.QueryContext(ctx, `SELECT "key", value FROM site_settings ORDER BY "key"`)
	if err != nil {
		return nil, fmt.Errorf("query site_settings: %w", err)
	}
	defer rows.Close()

	out := map[string]string{}
	for rows.Next() {
		var s model.SiteSetting
		if err := rows.Scan(&s.Key, &s.Value); err != nil {
			return nil, fmt.Errorf("scan site_settings: %w", err)
		}
		out[s.Key] = s.Value
	}
	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("iterasi site_settings: %w", err)
	}
	return out, nil
}

// Count menghitung jumlah baris setting.
func (r *SiteRepository) Count(ctx context.Context) (int, error) {
	var n int
	if err := r.db.QueryRowContext(ctx, `SELECT COUNT(1) FROM site_settings`).Scan(&n); err != nil {
		return 0, fmt.Errorf("hitung site_settings: %w", err)
	}
	return n, nil
}

// Upsert menyimpan satu setting (insert atau update).
func (r *SiteRepository) Upsert(ctx context.Context, key, value string) error {
	const q = `INSERT INTO site_settings ("key", value) VALUES (?, ?)
		ON CONFLICT("key") DO UPDATE SET value = excluded.value`
	if _, err := r.db.ExecContext(ctx, q, key, value); err != nil {
		return fmt.Errorf("upsert site_settings %q: %w", key, err)
	}
	return nil
}

// UpsertMany menyimpan banyak setting dalam satu transaksi.
func (r *SiteRepository) UpsertMany(ctx context.Context, settings []model.SiteSettingSeed) error {
	tx, err := r.db.BeginTx(ctx, nil)
	if err != nil {
		return fmt.Errorf("mulai transaksi site_settings: %w", err)
	}
	defer func() { _ = tx.Rollback() }()

	const q = `INSERT INTO site_settings ("key", value) VALUES (?, ?)
		ON CONFLICT("key") DO UPDATE SET value = excluded.value`
	for _, s := range settings {
		if _, err := tx.ExecContext(ctx, q, s.Key, s.Value); err != nil {
			return fmt.Errorf("upsert site_settings %q: %w", s.Key, err)
		}
	}
	if err := tx.Commit(); err != nil {
		return fmt.Errorf("commit site_settings: %w", err)
	}
	return nil
}
