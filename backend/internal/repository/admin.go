package repository

import (
	"context"
	"database/sql"
	"errors"
	"fmt"

	"seasonscoffee/backend/internal/model"
)

// AdminRepository mengelola tabel admin_users.
type AdminRepository struct {
	db *sql.DB
}

// NewAdminRepository membuat repository admin.
func NewAdminRepository(db *sql.DB) *AdminRepository {
	return &AdminRepository{db: db}
}

const adminColumns = `id, username, password_hash, created_at`

func scanAdmin(s interface{ Scan(...any) error }) (model.AdminUser, error) {
	var u model.AdminUser
	err := s.Scan(&u.ID, &u.Username, &u.PasswordHash, &u.CreatedAt)
	return u, err
}

// FindByUsername mengambil admin berdasarkan username.
func (r *AdminRepository) FindByUsername(ctx context.Context, username string) (model.AdminUser, error) {
	row := r.db.QueryRowContext(ctx,
		`SELECT `+adminColumns+` FROM admin_users WHERE username = ?`, username)
	u, err := scanAdmin(row)
	if errors.Is(err, sql.ErrNoRows) {
		return model.AdminUser{}, ErrNotFound
	}
	if err != nil {
		return model.AdminUser{}, fmt.Errorf("ambil admin_users %q: %w", username, err)
	}
	return u, nil
}

// Create menyimpan admin baru.
func (r *AdminRepository) Create(ctx context.Context, u *model.AdminUser) error {
	if _, err := r.db.ExecContext(ctx,
		`INSERT INTO admin_users (username, password_hash) VALUES (?, ?)`,
		u.Username, u.PasswordHash); err != nil {
		return fmt.Errorf("simpan admin_users: %w", err)
	}
	saved, err := r.FindByUsername(ctx, u.Username)
	if err != nil {
		return err
	}
	*u = saved
	return nil
}

// Count menghitung jumlah admin (dipakai seed).
func (r *AdminRepository) Count(ctx context.Context) (int, error) {
	var n int
	if err := r.db.QueryRowContext(ctx, `SELECT COUNT(1) FROM admin_users`).Scan(&n); err != nil {
		return 0, fmt.Errorf("hitung admin_users: %w", err)
	}
	return n, nil
}
