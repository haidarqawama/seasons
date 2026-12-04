package repository

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"time"

	"seasonscoffee/backend/internal/model"
)

// ReservationRepository mengelola tabel reservations.
type ReservationRepository struct {
	db *sql.DB
}

// NewReservationRepository membuat repository reservasi.
func NewReservationRepository(db *sql.DB) *ReservationRepository {
	return &ReservationRepository{db: db}
}

const reservationColumns = `id, name, phone, party_size, reserved_date, reserved_time, area, note, status, created_at`

func scanReservation(s interface{ Scan(...any) error }) (model.Reservation, error) {
	var r model.Reservation
	err := s.Scan(&r.ID, &r.Name, &r.Phone, &r.PartySize, &r.ReservedDate,
		&r.ReservedTime, &r.Area, &r.Note, &r.Status, &r.CreatedAt)
	return r, err
}

// Create menyimpan reservasi baru; mengisi res.ID dan res.CreatedAt.
func (r *ReservationRepository) Create(ctx context.Context, res *model.Reservation) error {
	out, err := r.db.ExecContext(ctx,
		`INSERT INTO reservations (name, phone, party_size, reserved_date, reserved_time, area, note, status)
		 VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
		res.Name, res.Phone, res.PartySize, res.ReservedDate, res.ReservedTime, res.Area, res.Note, res.Status)
	if err != nil {
		return fmt.Errorf("simpan reservations: %w", err)
	}
	id, err := out.LastInsertId()
	if err != nil {
		return fmt.Errorf("ambil id reservations: %w", err)
	}
	res.ID = id
	res.CreatedAt = time.Now().UTC()
	return nil
}

// List mengembalikan reservasi; date == "" = semua, selain itu filter reserved_date = date.
func (r *ReservationRepository) List(ctx context.Context, date string) ([]model.Reservation, error) {
	q := `SELECT ` + reservationColumns + ` FROM reservations`
	args := []any{}
	if date != "" {
		q += ` WHERE reserved_date = ?`
		args = append(args, date)
	}
	q += ` ORDER BY reserved_date ASC, reserved_time ASC, id ASC`

	rows, err := r.db.QueryContext(ctx, q, args...)
	if err != nil {
		return nil, fmt.Errorf("query reservations: %w", err)
	}
	defer rows.Close()

	out := []model.Reservation{}
	for rows.Next() {
		rv, err := scanReservation(rows)
		if err != nil {
			return nil, fmt.Errorf("scan reservations: %w", err)
		}
		out = append(out, rv)
	}
	return out, rows.Err()
}

// UpdateStatus mengubah status reservasi berdasarkan id; mengembalikan false jika tidak ditemukan.
func (r *ReservationRepository) UpdateStatus(ctx context.Context, id int64, status string) (bool, error) {
	out, err := r.db.ExecContext(ctx,
		`UPDATE reservations SET status = ? WHERE id = ?`,
		status, id)
	if err != nil {
		return false, fmt.Errorf("update status reservations: %w", err)
	}
	affected, err := out.RowsAffected()
	if err != nil {
		return false, fmt.Errorf("cek rows affected reservations: %w", err)
	}
	return affected > 0, nil
}

// FindByID mengambil satu reservasi berdasarkan id.
func (r *ReservationRepository) FindByID(ctx context.Context, id int64) (model.Reservation, bool, error) {
	row := r.db.QueryRowContext(ctx,
		`SELECT `+reservationColumns+` FROM reservations WHERE id = ?`, id)
	rv, err := scanReservation(row)
	if errors.Is(err, sql.ErrNoRows) {
		return model.Reservation{}, false, nil
	}
	if err != nil {
		return model.Reservation{}, false, fmt.Errorf("find reservation by id: %w", err)
	}
	return rv, true, nil
}
