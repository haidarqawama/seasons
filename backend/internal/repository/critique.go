package repository

import (
	"context"
	"database/sql"
	"fmt"
	"time"
)

// Critique adalah entitas kritik & saran tamu.
type Critique struct {
	ID          int64     `json:"id"`
	Name        string    `json:"name"`
	VisitedDate string    `json:"visited_date"`
	VisitedTime string    `json:"visited_time"`
	MenuName    string    `json:"menu_name"`
	Content     string    `json:"content"`
	CreatedAt   time.Time `json:"created_at"`
}

// MenuStat adalah agregat jumlah kritik per menu.
type MenuStat struct {
	MenuName string `json:"menu_name"`
	Count    int64  `json:"count"`
}

// CritiqueRepository mengelola tabel critiques.
type CritiqueRepository struct {
	db *sql.DB
}

// NewCritiqueRepository membuat repository kritik & saran.
func NewCritiqueRepository(db *sql.DB) *CritiqueRepository {
	return &CritiqueRepository{db: db}
}

const critiqueColumns = `id, name, visited_date, visited_time, menu_name, content, created_at`

// Create menyimpan kritik baru dan mengembalikan id-nya (c.ID ikut terisi).
func (r *CritiqueRepository) Create(ctx context.Context, c *Critique) (int64, error) {
	out, err := r.db.ExecContext(ctx,
		`INSERT INTO critiques (name, visited_date, visited_time, menu_name, content)
		 VALUES (?, ?, ?, ?, ?)`,
		c.Name, c.VisitedDate, c.VisitedTime, c.MenuName, c.Content)
	if err != nil {
		return 0, fmt.Errorf("simpan critiques: %w", err)
	}
	id, err := out.LastInsertId()
	if err != nil {
		return 0, fmt.Errorf("ambil id critiques: %w", err)
	}
	c.ID = id
	return id, nil
}

// List mengembalikan semua kritik, terbaru di atas (id menurun).
func (r *CritiqueRepository) List(ctx context.Context) ([]Critique, error) {
	rows, err := r.db.QueryContext(ctx,
		`SELECT `+critiqueColumns+` FROM critiques ORDER BY id DESC`)
	if err != nil {
		return nil, fmt.Errorf("query critiques: %w", err)
	}
	defer rows.Close()

	out := []Critique{}
	for rows.Next() {
		var c Critique
		if err := rows.Scan(&c.ID, &c.Name, &c.VisitedDate, &c.VisitedTime,
			&c.MenuName, &c.Content, &c.CreatedAt); err != nil {
			return nil, fmt.Errorf("scan critiques: %w", err)
		}
		out = append(out, c)
	}
	return out, rows.Err()
}

// MenuStats menghitung kritik per menu, terbanyak dulu lalu nama menaik.
func (r *CritiqueRepository) MenuStats(ctx context.Context) ([]MenuStat, error) {
	rows, err := r.db.QueryContext(ctx,
		`SELECT menu_name, COUNT(*) AS count FROM critiques
		 GROUP BY menu_name ORDER BY count DESC, menu_name ASC`)
	if err != nil {
		return nil, fmt.Errorf("query menu stats critiques: %w", err)
	}
	defer rows.Close()

	out := []MenuStat{}
	for rows.Next() {
		var s MenuStat
		if err := rows.Scan(&s.MenuName, &s.Count); err != nil {
			return nil, fmt.Errorf("scan menu stats critiques: %w", err)
		}
		out = append(out, s)
	}
	return out, rows.Err()
}
