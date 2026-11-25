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
	MenuNames   []string  `json:"menu_names"`
	Content     string    `json:"content"`
	CreatedAt   time.Time `json:"created_at"`
}

// MenuStat adalah agregat jumlah kritik per menu.
type MenuStat struct {
	MenuName string `json:"menu_name"`
	Count    int64  `json:"count"`
}

// CritiqueRepository mengelola tabel critiques dan critique_menus.
type CritiqueRepository struct {
	db *sql.DB
}

// NewCritiqueRepository membuat repository kritik & saran.
func NewCritiqueRepository(db *sql.DB) *CritiqueRepository {
	return &CritiqueRepository{db: db}
}

// Create menyimpan kritik baru dan baris pivot menunya dalam satu transaksi.
func (r *CritiqueRepository) Create(ctx context.Context, c *Critique) (int64, error) {
	tx, err := r.db.BeginTx(ctx, nil)
	if err != nil {
		return 0, fmt.Errorf("mulai transaksi critiques: %w", err)
	}
	defer tx.Rollback()

	out, err := tx.ExecContext(ctx,
		`INSERT INTO critiques (name, visited_date, visited_time, content)
		 VALUES (?, ?, ?, ?)`,
		c.Name, c.VisitedDate, c.VisitedTime, c.Content)
	if err != nil {
		return 0, fmt.Errorf("simpan critiques: %w", err)
	}
	id, err := out.LastInsertId()
	if err != nil {
		return 0, fmt.Errorf("ambil id critiques: %w", err)
	}
	c.ID = id

	if len(c.MenuNames) > 0 {
		stmt, err := tx.PrepareContext(ctx,
			`INSERT INTO critique_menus (critique_id, menu_name) VALUES (?, ?)`)
		if err != nil {
			return 0, fmt.Errorf("siapkan insert critique_menus: %w", err)
		}
		defer stmt.Close()

		for _, name := range c.MenuNames {
			if _, err := stmt.ExecContext(ctx, id, name); err != nil {
				return 0, fmt.Errorf("simpan critique_menus: %w", err)
			}
		}
	}

	if err := tx.Commit(); err != nil {
		return 0, fmt.Errorf("commit critiques: %w", err)
	}
	return id, nil
}

// List mengembalikan semua kritik, terbaru di atas (id menurun), beserta menu_names.
func (r *CritiqueRepository) List(ctx context.Context) ([]Critique, error) {
	rows, err := r.db.QueryContext(ctx,
		`SELECT id, name, visited_date, visited_time, content, created_at
		 FROM critiques ORDER BY id DESC`)
	if err != nil {
		return nil, fmt.Errorf("query critiques: %w", err)
	}
	defer rows.Close()

	out := []Critique{}
	indices := make(map[int64]int)
	for rows.Next() {
		var c Critique
		c.MenuNames = []string{}
		if err := rows.Scan(&c.ID, &c.Name, &c.VisitedDate, &c.VisitedTime,
			&c.Content, &c.CreatedAt); err != nil {
			return nil, fmt.Errorf("scan critiques: %w", err)
		}
		indices[c.ID] = len(out)
		out = append(out, c)
	}
	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("iterasi critiques: %w", err)
	}
	if len(out) == 0 {
		return out, nil
	}

	menuRows, err := r.db.QueryContext(ctx,
		`SELECT critique_id, menu_name FROM critique_menus
		 ORDER BY critique_id DESC, menu_name ASC`)
	if err != nil {
		return nil, fmt.Errorf("query critique_menus: %w", err)
	}
	defer menuRows.Close()

	for menuRows.Next() {
		var cID int64
		var menuName string
		if err := menuRows.Scan(&cID, &menuName); err != nil {
			return nil, fmt.Errorf("scan critique_menus: %w", err)
		}
		if idx, ok := indices[cID]; ok {
			out[idx].MenuNames = append(out[idx].MenuNames, menuName)
		}
	}
	if err := menuRows.Err(); err != nil {
		return nil, fmt.Errorf("iterasi critique_menus: %w", err)
	}

	return out, nil
}

// MenuStats menghitung kritik per menu dari tabel pivot, terbanyak dulu lalu nama menaik.
func (r *CritiqueRepository) MenuStats(ctx context.Context) ([]MenuStat, error) {
	rows, err := r.db.QueryContext(ctx,
		`SELECT cm.menu_name, COUNT(*) AS count
		 FROM critique_menus cm
		 GROUP BY cm.menu_name
		 ORDER BY count DESC, cm.menu_name ASC`)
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
