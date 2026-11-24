package repository

import (
	"context"
	"database/sql"
	"fmt"

	"github.com/go-sql-driver/mysql"

	"seasonscoffee/backend/internal/model"
)

// Kueri upsert site_settings per dialect. MariaDB memakai
// ON DUPLICATE KEY UPDATE; SQLite (hanya dipakai suite tes lama) memakai
// ON CONFLICT. Keduanya tidak saling didukung lintas engine.
const (
	upsertMariaDBQuery = "INSERT INTO site_settings (`key`, value) VALUES (?, ?) " +
		"ON DUPLICATE KEY UPDATE value = VALUES(value)"
	upsertSQLiteQuery = `INSERT INTO site_settings ("key", value) VALUES (?, ?)
		ON CONFLICT("key") DO UPDATE SET value = excluded.value`
)

// SiteRepository mengelola tabel site_settings.
type SiteRepository struct {
	db      *sql.DB
	upsertQ string
}

// NewSiteRepository membuat repository site settings.
// Sintaks upsert dipilih otomatis dari driver koneksi (MariaDB vs SQLite).
func NewSiteRepository(db *sql.DB) *SiteRepository {
	q := upsertSQLiteQuery
	if _, ok := db.Driver().(*mysql.MySQLDriver); ok {
		q = upsertMariaDBQuery
	}
	return &SiteRepository{db: db, upsertQ: q}
}

// All mengembalikan semua setting sebagai objek key-value.
func (r *SiteRepository) All(ctx context.Context) (map[string]string, error) {
	rows, err := r.db.QueryContext(ctx, "SELECT `key`, value FROM site_settings ORDER BY `key`")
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
	if _, err := r.db.ExecContext(ctx, r.upsertQ, key, value); err != nil {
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

	for _, s := range settings {
		if _, err := tx.ExecContext(ctx, r.upsertQ, s.Key, s.Value); err != nil {
			return fmt.Errorf("upsert site_settings %q: %w", s.Key, err)
		}
	}
	if err := tx.Commit(); err != nil {
		return fmt.Errorf("commit site_settings: %w", err)
	}
	return nil
}
