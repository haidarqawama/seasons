package repository

import (
	"context"
	"database/sql"
	"errors"
	"fmt"

	"seasonscoffee/backend/internal/model"
)

// GalleryRepository mengelola tabel galleries.
type GalleryRepository struct {
	db *sql.DB
}

// NewGalleryRepository membuat repository galeri.
func NewGalleryRepository(db *sql.DB) *GalleryRepository {
	return &GalleryRepository{db: db}
}

const galleryColumns = `id, image_path, label, sort_order, created_at`

func scanGallery(s interface{ Scan(...any) error }) (model.Gallery, error) {
	var g model.Gallery
	err := s.Scan(&g.ID, &g.ImagePath, &g.Label, &g.SortOrder, &g.CreatedAt)
	return g, err
}

// List mengembalikan semua foto galeri terurut.
func (r *GalleryRepository) List(ctx context.Context) ([]model.Gallery, error) {
	rows, err := r.db.QueryContext(ctx,
		`SELECT `+galleryColumns+` FROM galleries ORDER BY sort_order, id`)
	if err != nil {
		return nil, fmt.Errorf("query galleries: %w", err)
	}
	defer rows.Close()

	out := []model.Gallery{}
	for rows.Next() {
		g, err := scanGallery(rows)
		if err != nil {
			return nil, fmt.Errorf("scan galleries: %w", err)
		}
		out = append(out, g)
	}
	return out, rows.Err()
}

// ByID mengambil satu foto galeri.
func (r *GalleryRepository) ByID(ctx context.Context, id int64) (model.Gallery, error) {
	row := r.db.QueryRowContext(ctx,
		`SELECT `+galleryColumns+` FROM galleries WHERE id = ?`, id)
	g, err := scanGallery(row)
	if errors.Is(err, sql.ErrNoRows) {
		return model.Gallery{}, ErrNotFound
	}
	if err != nil {
		return model.Gallery{}, fmt.Errorf("ambil galleries %d: %w", id, err)
	}
	return g, nil
}

// Create menyimpan foto galeri baru.
func (r *GalleryRepository) Create(ctx context.Context, g *model.Gallery) error {
	res, err := r.db.ExecContext(ctx,
		`INSERT INTO galleries (image_path, label, sort_order) VALUES (?, ?, ?)`,
		g.ImagePath, g.Label, g.SortOrder)
	if err != nil {
		return fmt.Errorf("simpan galleries: %w", err)
	}
	id, err := res.LastInsertId()
	if err != nil {
		return fmt.Errorf("ambil id galleries: %w", err)
	}
	saved, err := r.ByID(ctx, id)
	if err != nil {
		return err
	}
	*g = saved
	return nil
}

// Update mengubah foto galeri.
func (r *GalleryRepository) Update(ctx context.Context, g *model.Gallery) error {
	res, err := r.db.ExecContext(ctx,
		`UPDATE galleries SET image_path = ?, label = ?, sort_order = ? WHERE id = ?`,
		g.ImagePath, g.Label, g.SortOrder, g.ID)
	if err != nil {
		return fmt.Errorf("ubah galleries %d: %w", g.ID, err)
	}
	if err := affectedOrNotFound(res); err != nil {
		return err
	}
	saved, err := r.ByID(ctx, g.ID)
	if err != nil {
		return err
	}
	*g = saved
	return nil
}

// Delete menghapus foto galeri.
func (r *GalleryRepository) Delete(ctx context.Context, id int64) error {
	res, err := r.db.ExecContext(ctx, `DELETE FROM galleries WHERE id = ?`, id)
	if err != nil {
		return fmt.Errorf("hapus galleries %d: %w", id, err)
	}
	return affectedOrNotFound(res)
}

// Count menghitung jumlah foto galeri (dipakai seed).
func (r *GalleryRepository) Count(ctx context.Context) (int, error) {
	var n int
	if err := r.db.QueryRowContext(ctx, `SELECT COUNT(1) FROM galleries`).Scan(&n); err != nil {
		return 0, fmt.Errorf("hitung galleries: %w", err)
	}
	return n, nil
}
