package repository

import (
	"context"
	"database/sql"
	"errors"
	"fmt"

	"seasonscoffee/backend/internal/model"
)

// ReviewRepository mengelola tabel reviews.
type ReviewRepository struct {
	db *sql.DB
}

// NewReviewRepository membuat repository review.
func NewReviewRepository(db *sql.DB) *ReviewRepository {
	return &ReviewRepository{db: db}
}

const reviewColumns = `id, author, body, rating, source, is_published, sort_order, created_at`

func scanReview(s interface{ Scan(...any) error }) (model.Review, error) {
	var r model.Review
	err := s.Scan(&r.ID, &r.Author, &r.Body, &r.Rating, &r.Source,
		&r.IsPublished, &r.SortOrder, &r.CreatedAt)
	return r, err
}

// List mengembalikan review; publishedOnly=true hanya yang is_published = 1.
func (r *ReviewRepository) List(ctx context.Context, publishedOnly bool) ([]model.Review, error) {
	q := `SELECT ` + reviewColumns + ` FROM reviews`
	if publishedOnly {
		q += ` WHERE is_published = 1`
	}
	q += ` ORDER BY sort_order, id`

	rows, err := r.db.QueryContext(ctx, q)
	if err != nil {
		return nil, fmt.Errorf("query reviews: %w", err)
	}
	defer rows.Close()

	out := []model.Review{}
	for rows.Next() {
		rv, err := scanReview(rows)
		if err != nil {
			return nil, fmt.Errorf("scan reviews: %w", err)
		}
		out = append(out, rv)
	}
	return out, rows.Err()
}

// ByID mengambil satu review.
func (r *ReviewRepository) ByID(ctx context.Context, id int64) (model.Review, error) {
	row := r.db.QueryRowContext(ctx,
		`SELECT `+reviewColumns+` FROM reviews WHERE id = ?`, id)
	rv, err := scanReview(row)
	if errors.Is(err, sql.ErrNoRows) {
		return model.Review{}, ErrNotFound
	}
	if err != nil {
		return model.Review{}, fmt.Errorf("ambil reviews %d: %w", id, err)
	}
	return rv, nil
}

// Create menyimpan review baru.
func (r *ReviewRepository) Create(ctx context.Context, rv *model.Review) error {
	res, err := r.db.ExecContext(ctx,
		`INSERT INTO reviews (author, body, rating, source, is_published, sort_order)
		 VALUES (?, ?, ?, ?, ?, ?)`,
		rv.Author, rv.Body, rv.Rating, rv.Source, boolToInt(rv.IsPublished), rv.SortOrder)
	if err != nil {
		return fmt.Errorf("simpan reviews: %w", err)
	}
	id, err := res.LastInsertId()
	if err != nil {
		return fmt.Errorf("ambil id reviews: %w", err)
	}
	saved, err := r.ByID(ctx, id)
	if err != nil {
		return err
	}
	*rv = saved
	return nil
}

// Update mengubah review.
func (r *ReviewRepository) Update(ctx context.Context, rv *model.Review) error {
	res, err := r.db.ExecContext(ctx,
		`UPDATE reviews
		 SET author = ?, body = ?, rating = ?, source = ?, is_published = ?, sort_order = ?
		 WHERE id = ?`,
		rv.Author, rv.Body, rv.Rating, rv.Source, boolToInt(rv.IsPublished), rv.SortOrder, rv.ID)
	if err != nil {
		return fmt.Errorf("ubah reviews %d: %w", rv.ID, err)
	}
	if err := affectedOrNotFound(res); err != nil {
		return err
	}
	saved, err := r.ByID(ctx, rv.ID)
	if err != nil {
		return err
	}
	*rv = saved
	return nil
}

// Delete menghapus review.
func (r *ReviewRepository) Delete(ctx context.Context, id int64) error {
	res, err := r.db.ExecContext(ctx, `DELETE FROM reviews WHERE id = ?`, id)
	if err != nil {
		return fmt.Errorf("hapus reviews %d: %w", id, err)
	}
	return affectedOrNotFound(res)
}

// Count menghitung jumlah review (dipakai seed).
func (r *ReviewRepository) Count(ctx context.Context) (int, error) {
	var n int
	if err := r.db.QueryRowContext(ctx, `SELECT COUNT(1) FROM reviews`).Scan(&n); err != nil {
		return 0, fmt.Errorf("hitung reviews: %w", err)
	}
	return n, nil
}
