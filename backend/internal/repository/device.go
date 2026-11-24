package repository

import (
	"context"
	"database/sql"
	"fmt"
)

// DeviceRepository mengelola tabel device_tokens (token push FCM).
// Sintaks upsert memakai MariaDB ON DUPLICATE KEY UPDATE.
type DeviceRepository struct {
	db *sql.DB
}

// NewDeviceRepository membuat repository token device.
func NewDeviceRepository(db *sql.DB) *DeviceRepository {
	return &DeviceRepository{db: db}
}

// Upsert menyimpan token; token sama → platform diperbarui + updated_at segar.
func (r *DeviceRepository) Upsert(ctx context.Context, token, platform string) error {
	_, err := r.db.ExecContext(ctx,
		`INSERT INTO device_tokens (token, platform) VALUES (?, ?)
		 ON DUPLICATE KEY UPDATE platform = VALUES(platform), updated_at = UTC_TIMESTAMP()`,
		token, platform)
	if err != nil {
		return fmt.Errorf("upsert device_tokens: %w", err)
	}
	return nil
}

// List mengembalikan semua token device terdaftar.
func (r *DeviceRepository) List(ctx context.Context) ([]string, error) {
	rows, err := r.db.QueryContext(ctx, `SELECT token FROM device_tokens ORDER BY id`)
	if err != nil {
		return nil, fmt.Errorf("query device_tokens: %w", err)
	}
	defer rows.Close()

	out := []string{}
	for rows.Next() {
		var token string
		if err := rows.Scan(&token); err != nil {
			return nil, fmt.Errorf("scan device_tokens: %w", err)
		}
		out = append(out, token)
	}
	return out, rows.Err()
}

// Delete menghapus satu token. Token yang sudah absen bukan error
// (idempoten) agar pembersihan token mati tidak gagal saat balapan.
func (r *DeviceRepository) Delete(ctx context.Context, token string) error {
	if _, err := r.db.ExecContext(ctx, `DELETE FROM device_tokens WHERE token = ?`, token); err != nil {
		return fmt.Errorf("hapus device_tokens: %w", err)
	}
	return nil
}
