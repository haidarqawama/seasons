package repository

import (
	"context"
	"database/sql"
	"errors"
	"fmt"

	"seasonscoffee/backend/internal/model"
)

// MenuRepository mengelola menu_categories dan menu_items.
type MenuRepository struct {
	db *sql.DB
}

// NewMenuRepository membuat repository menu.
func NewMenuRepository(db *sql.DB) *MenuRepository {
	return &MenuRepository{db: db}
}

const categoryColumns = `id, name, slug, sort_order, created_at, updated_at`
const itemColumns = `id, category_id, name, description, price, image_path,
	is_recommended, is_available, sort_order, created_at, updated_at`

func scanCategory(s interface{ Scan(...any) error }) (model.MenuCategory, error) {
	var c model.MenuCategory
	err := s.Scan(&c.ID, &c.Name, &c.Slug, &c.SortOrder, &c.CreatedAt, &c.UpdatedAt)
	return c, err
}

func scanItem(s interface{ Scan(...any) error }) (model.MenuItem, error) {
	var it model.MenuItem
	err := s.Scan(&it.ID, &it.CategoryID, &it.Name, &it.Description, &it.Price,
		&it.ImagePath, &it.IsRecommended, &it.IsAvailable, &it.SortOrder,
		&it.CreatedAt, &it.UpdatedAt)
	return it, err
}

// Categories mengembalikan semua kategori terurut.
func (r *MenuRepository) Categories(ctx context.Context) ([]model.MenuCategory, error) {
	rows, err := r.db.QueryContext(ctx,
		`SELECT `+categoryColumns+` FROM menu_categories ORDER BY sort_order, id`)
	if err != nil {
		return nil, fmt.Errorf("query menu_categories: %w", err)
	}
	defer rows.Close()

	out := []model.MenuCategory{}
	for rows.Next() {
		c, err := scanCategory(rows)
		if err != nil {
			return nil, fmt.Errorf("scan menu_categories: %w", err)
		}
		out = append(out, c)
	}
	return out, rows.Err()
}

// CategoryByID mengambil satu kategori.
func (r *MenuRepository) CategoryByID(ctx context.Context, id int64) (model.MenuCategory, error) {
	row := r.db.QueryRowContext(ctx,
		`SELECT `+categoryColumns+` FROM menu_categories WHERE id = ?`, id)
	c, err := scanCategory(row)
	if errors.Is(err, sql.ErrNoRows) {
		return model.MenuCategory{}, ErrNotFound
	}
	if err != nil {
		return model.MenuCategory{}, fmt.Errorf("ambil menu_categories %d: %w", id, err)
	}
	return c, nil
}

// CategoryBySlug mengambil satu kategori berdasarkan slug.
func (r *MenuRepository) CategoryBySlug(ctx context.Context, slug string) (model.MenuCategory, error) {
	row := r.db.QueryRowContext(ctx,
		`SELECT `+categoryColumns+` FROM menu_categories WHERE slug = ?`, slug)
	c, err := scanCategory(row)
	if errors.Is(err, sql.ErrNoRows) {
		return model.MenuCategory{}, ErrNotFound
	}
	if err != nil {
		return model.MenuCategory{}, fmt.Errorf("ambil menu_categories %q: %w", slug, err)
	}
	return c, nil
}

// CreateCategory menyimpan kategori baru dan mengembalikan data lengkapnya.
func (r *MenuRepository) CreateCategory(ctx context.Context, c *model.MenuCategory) error {
	res, err := r.db.ExecContext(ctx,
		`INSERT INTO menu_categories (name, slug, sort_order) VALUES (?, ?, ?)`,
		c.Name, c.Slug, c.SortOrder)
	if err != nil {
		return fmt.Errorf("simpan menu_categories: %w", err)
	}
	id, err := res.LastInsertId()
	if err != nil {
		return fmt.Errorf("ambil id menu_categories: %w", err)
	}
	saved, err := r.CategoryByID(ctx, id)
	if err != nil {
		return err
	}
	*c = saved
	return nil
}

// UpdateCategory memperbarui kategori yang ada.
func (r *MenuRepository) UpdateCategory(ctx context.Context, c *model.MenuCategory) error {
	res, err := r.db.ExecContext(ctx,
		`UPDATE menu_categories
		 SET name = ?, slug = ?, sort_order = ?, updated_at = CURRENT_TIMESTAMP
		 WHERE id = ?`,
		c.Name, c.Slug, c.SortOrder, c.ID)
	if err != nil {
		return fmt.Errorf("ubah menu_categories %d: %w", c.ID, err)
	}
	if err := affectedOrNotFound(res); err != nil {
		return err
	}
	saved, err := r.CategoryByID(ctx, c.ID)
	if err != nil {
		return err
	}
	*c = saved
	return nil
}

// DeleteCategory menghapus kategori beserta item di dalamnya (ON DELETE CASCADE).
func (r *MenuRepository) DeleteCategory(ctx context.Context, id int64) error {
	res, err := r.db.ExecContext(ctx, `DELETE FROM menu_categories WHERE id = ?`, id)
	if err != nil {
		return fmt.Errorf("hapus menu_categories %d: %w", id, err)
	}
	return affectedOrNotFound(res)
}

// Items mengembalikan item menu; categoryID 0 berarti semua kategori.
func (r *MenuRepository) Items(ctx context.Context, categoryID int64) ([]model.MenuItem, error) {
	q := `SELECT ` + itemColumns + ` FROM menu_items`
	args := []any{}
	if categoryID > 0 {
		q += ` WHERE category_id = ?`
		args = append(args, categoryID)
	}
	q += ` ORDER BY category_id, sort_order, id`

	rows, err := r.db.QueryContext(ctx, q, args...)
	if err != nil {
		return nil, fmt.Errorf("query menu_items: %w", err)
	}
	defer rows.Close()

	out := []model.MenuItem{}
	for rows.Next() {
		it, err := scanItem(rows)
		if err != nil {
			return nil, fmt.Errorf("scan menu_items: %w", err)
		}
		out = append(out, it)
	}
	return out, rows.Err()
}

// ItemByID mengambil satu item menu.
func (r *MenuRepository) ItemByID(ctx context.Context, id int64) (model.MenuItem, error) {
	row := r.db.QueryRowContext(ctx,
		`SELECT `+itemColumns+` FROM menu_items WHERE id = ?`, id)
	it, err := scanItem(row)
	if errors.Is(err, sql.ErrNoRows) {
		return model.MenuItem{}, ErrNotFound
	}
	if err != nil {
		return model.MenuItem{}, fmt.Errorf("ambil menu_items %d: %w", id, err)
	}
	return it, nil
}

// CreateItem menyimpan item menu baru.
func (r *MenuRepository) CreateItem(ctx context.Context, it *model.MenuItem) error {
	const q = `INSERT INTO menu_items
		(category_id, name, description, price, image_path, is_recommended, is_available, sort_order)
		VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
	res, err := r.db.ExecContext(ctx, q, it.CategoryID, it.Name, it.Description, it.Price,
		it.ImagePath, boolToInt(it.IsRecommended), boolToInt(it.IsAvailable), it.SortOrder)
	if err != nil {
		return fmt.Errorf("simpan menu_items: %w", err)
	}
	id, err := res.LastInsertId()
	if err != nil {
		return fmt.Errorf("ambil id menu_items: %w", err)
	}
	saved, err := r.ItemByID(ctx, id)
	if err != nil {
		return err
	}
	*it = saved
	return nil
}

// UpdateItem memperbarui item menu.
func (r *MenuRepository) UpdateItem(ctx context.Context, it *model.MenuItem) error {
	const q = `UPDATE menu_items
		SET category_id = ?, name = ?, description = ?, price = ?, image_path = ?,
		    is_recommended = ?, is_available = ?, sort_order = ?, updated_at = CURRENT_TIMESTAMP
		WHERE id = ?`
	res, err := r.db.ExecContext(ctx, q, it.CategoryID, it.Name, it.Description, it.Price,
		it.ImagePath, boolToInt(it.IsRecommended), boolToInt(it.IsAvailable), it.SortOrder, it.ID)
	if err != nil {
		return fmt.Errorf("ubah menu_items %d: %w", it.ID, err)
	}
	if err := affectedOrNotFound(res); err != nil {
		return err
	}
	saved, err := r.ItemByID(ctx, it.ID)
	if err != nil {
		return err
	}
	*it = saved
	return nil
}

// DeleteItem menghapus item menu.
func (r *MenuRepository) DeleteItem(ctx context.Context, id int64) error {
	res, err := r.db.ExecContext(ctx, `DELETE FROM menu_items WHERE id = ?`, id)
	if err != nil {
		return fmt.Errorf("hapus menu_items %d: %w", id, err)
	}
	return affectedOrNotFound(res)
}

// Groups mengembalikan kategori beserta item-itemnya. onlyAvailable=true
// membatasi item ke yang tersedia saja (dipakai endpoint publik).
func (r *MenuRepository) Groups(ctx context.Context, onlyAvailable bool) ([]model.MenuGroup, error) {
	categories, err := r.Categories(ctx)
	if err != nil {
		return nil, err
	}

	q := `SELECT ` + itemColumns + ` FROM menu_items`
	if onlyAvailable {
		q += ` WHERE is_available = 1`
	}
	q += ` ORDER BY category_id, sort_order, id`

	rows, err := r.db.QueryContext(ctx, q)
	if err != nil {
		return nil, fmt.Errorf("query menu_items: %w", err)
	}
	defer rows.Close()

	groups := make([]model.MenuGroup, 0, len(categories))
	index := make(map[int64]int, len(categories))
	for _, c := range categories {
		index[c.ID] = len(groups)
		groups = append(groups, model.MenuGroup{MenuCategory: c, Items: []model.MenuItem{}})
	}

	for rows.Next() {
		it, err := scanItem(rows)
		if err != nil {
			return nil, fmt.Errorf("scan menu_items: %w", err)
		}
		if i, ok := index[it.CategoryID]; ok {
			groups[i].Items = append(groups[i].Items, it)
		}
	}
	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("iterasi menu_items: %w", err)
	}
	return groups, nil
}

// CountCategories menghitung jumlah kategori (dipakai seed).
func (r *MenuRepository) CountCategories(ctx context.Context) (int, error) {
	var n int
	if err := r.db.QueryRowContext(ctx, `SELECT COUNT(1) FROM menu_categories`).Scan(&n); err != nil {
		return 0, fmt.Errorf("hitung menu_categories: %w", err)
	}
	return n, nil
}

func boolToInt(b bool) int {
	if b {
		return 1
	}
	return 0
}
