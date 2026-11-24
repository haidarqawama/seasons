package importer

import (
	"context"
	"database/sql"
	"fmt"
	"sort"
	"strconv"
	"strings"
)

// Report merangkum hasil satu kali import: berapa baris tersalin per tabel
// dan reservasi mana yang sengaja tidak dipindahkan (ada di manifest dan
// ditemukan di sumber).
type Report struct {
	Copied   map[string]int
	Excluded []int64
}

// copyColumns adalah daftar kolom yang disalin per tabel, urutannya sama
// dengan SELECT sumber maupun INSERT target sehingga nilai tidak tertukar.
var copyColumns = map[string][]string{
	"site_settings":   {"key", "value"},
	"menu_categories": {"id", "name", "slug", "sort_order", "created_at", "updated_at"},
	"menu_items": {"id", "category_id", "name", "description", "price",
		"image_path", "is_recommended", "is_available", "sort_order",
		"created_at", "updated_at"},
	"galleries": {"id", "image_path", "label", "sort_order", "created_at"},
	"reviews": {"id", "author", "body", "rating", "source", "is_published",
		"sort_order", "created_at"},
	"admin_users": {"id", "username", "password_hash", "created_at"},
	"reservations": {"id", "name", "phone", "party_size", "reserved_date",
		"reserved_time", "note", "status", "area", "created_at"},
}

// itemCategoryRelQuery menghitung relasi menu_items → menu_categories yang
// valid; dipakai untuk memverifikasi integritas sebelum commit.
const itemCategoryRelQuery = `SELECT COUNT(*)
	FROM menu_items i JOIN menu_categories c ON c.id = i.category_id`

// Import memindahkan konten dari SQLite sumber (harus sudah dibuka lewat
// OpenReadOnly) ke MariaDB target.
//
// Urutan pengaman: (1) manifest divalidasi, (2) jumlah baris sumber wajib
// sama dengan manifest, (3) tabel konten target wajib kosong — kecuali
// schema_migrations yang memang metadata migrasi sendiri. Baru satu
// transaksi DML menyalin semua tabel; setiap kegagalan membatalkan seluruh
// transaksi. Sebelum commit, foreign key dan relasi item-kategori diverifikasi.
func Import(ctx context.Context, src, dst *sql.DB, m Manifest) (Report, error) {
	report := Report{Copied: map[string]int{}}
	if err := m.Validate(); err != nil {
		return report, fmt.Errorf("manifest tidak valid: %w", err)
	}
	for _, table := range ContentTables {
		if len(copyColumns[table]) == 0 {
			return report, fmt.Errorf("kolom salin untuk tabel %s belum diatur", table)
		}
	}

	// (1) Jumlah baris sumber harus persis seperti yang dijanjikan manifest.
	srcCounts, err := countContentTables(ctx, src)
	if err != nil {
		return report, fmt.Errorf("hitung baris sumber: %w", err)
	}
	for _, table := range ContentTables {
		if srcCounts[table] != m.RowCounts[table] {
			return report, fmt.Errorf("jumlah baris sumber %s = %d, manifest = %d; import dibatalkan",
				table, srcCounts[table], m.RowCounts[table])
		}
	}

	// (2) Target wajib kosong; jangan pernah menimpa atau menggabung diam-diam.
	for _, table := range ContentTables {
		var n int
		if err := dst.QueryRowContext(ctx, "SELECT COUNT(*) FROM "+table).Scan(&n); err != nil {
			return report, fmt.Errorf("cek target tabel %s: %w", table, err)
		}
		if n > 0 {
			return report, fmt.Errorf("target tabel %s sudah berisi %d baris; import dibatalkan tanpa menimpa",
				table, n)
		}
	}

	// (3) Satu transaksi DML untuk seluruh pemindahan.
	tx, err := dst.BeginTx(ctx, nil)
	if err != nil {
		return report, fmt.Errorf("mulai transaksi target: %w", err)
	}
	defer func() { _ = tx.Rollback() }() // no-op setelah commit berhasil

	excludedSet := make(map[int64]bool, len(m.ExcludedRSVP))
	for _, e := range m.ExcludedRSVP {
		excludedSet[e.ID] = true
	}

	for _, table := range ContentTables {
		copied, excluded, err := copyTable(ctx, tx, src, table, excludedSet)
		if err != nil {
			return report, err
		}
		report.Copied[table] = copied
		if table == "reservations" {
			report.Excluded = excluded
		}
	}

	if err := verifyBeforeCommit(ctx, tx, src, m, report); err != nil {
		return report, err
	}
	if err := tx.Commit(); err != nil {
		return report, fmt.Errorf("commit import: %w", err)
	}
	return report, nil
}

// copyTable menyalin satu tabel dari sumber ke transaksi target sambil
// mempertahankan ID. Untuk reservasi, baris yang tercantum di manifest
// dilewati — tidak ada penyaringan ID di luar manifest.
func copyTable(ctx context.Context, tx *sql.Tx, src *sql.DB, table string,
	excluded map[int64]bool) (copied int, excludedIDs []int64, err error) {

	cols := copyColumns[table]
	quoted := make([]string, len(cols))
	for i, c := range cols {
		quoted[i] = "`" + c + "`"
	}

	rows, err := src.QueryContext(ctx,
		"SELECT "+strings.Join(quoted, ", ")+" FROM "+table)
	if err != nil {
		return 0, nil, fmt.Errorf("baca sumber tabel %s: %w", table, err)
	}
	defer rows.Close()

	insert := "INSERT INTO " + table + " (" + strings.Join(quoted, ", ") +
		") VALUES (" + placeholders(len(cols)) + ")"
	stmt, err := tx.PrepareContext(ctx, insert)
	if err != nil {
		return 0, nil, fmt.Errorf("siapkan insert %s: %w", table, err)
	}
	defer stmt.Close()

	idIdx := indexOf(cols, "id")
	isReservations := table == "reservations"
	seenExcluded := map[int64]bool{}

	vals := make([]any, len(cols))
	ptrs := make([]any, len(cols))
	for i := range vals {
		ptrs[i] = &vals[i]
	}

	for rows.Next() {
		if err := rows.Scan(ptrs...); err != nil {
			return 0, nil, fmt.Errorf("baca baris %s: %w", table, err)
		}
		if isReservations {
			id := toInt64(vals[idIdx])
			if excluded[id] {
				if !seenExcluded[id] {
					seenExcluded[id] = true
					excludedIDs = append(excludedIDs, id)
				}
				continue
			}
		}
		if _, err := stmt.ExecContext(ctx, vals...); err != nil {
			if idIdx < 0 {
				return 0, nil, fmt.Errorf("salin %s: %w", table, err)
			}
			return 0, nil, fmt.Errorf("salin %s (id %v): %w", table, vals[idIdx], err)
		}
		copied++
	}
	if err := rows.Err(); err != nil {
		return 0, nil, fmt.Errorf("iterasi %s: %w", table, err)
	}
	sort.Slice(excludedIDs, func(i, j int) bool { return excludedIDs[i] < excludedIDs[j] })
	return copied, excludedIDs, nil
}

// verifyBeforeCommit memeriksa keadaan target di dalam transaksi yang sama
// sebelum commit: jumlah baris per tabel, foreign key menu_items, relasi
// item-kategori terhadap sumber, dan ketidakhadiran reservasi diecualikan.
func verifyBeforeCommit(ctx context.Context, tx *sql.Tx, src *sql.DB,
	m Manifest, report Report) error {

	for _, table := range ContentTables {
		var n int
		if err := tx.QueryRowContext(ctx, "SELECT COUNT(*) FROM "+table).Scan(&n); err != nil {
			return fmt.Errorf("verifikasi target tabel %s: %w", table, err)
		}
		if n != report.Copied[table] {
			return fmt.Errorf("target tabel %s berisi %d baris, laporan import %d",
				table, n, report.Copied[table])
		}
	}

	var orphans int
	if err := tx.QueryRowContext(ctx,
		`SELECT COUNT(*) FROM menu_items i
		 LEFT JOIN menu_categories c ON c.id = i.category_id
		 WHERE c.id IS NULL`).Scan(&orphans); err != nil {
		return fmt.Errorf("verifikasi foreign key menu_items: %w", err)
	}
	if orphans != 0 {
		return fmt.Errorf("ada %d menu_items tanpa kategori", orphans)
	}

	var srcRel, dstRel int
	if err := src.QueryRowContext(ctx, itemCategoryRelQuery).Scan(&srcRel); err != nil {
		return fmt.Errorf("hitung relasi item-kategori sumber: %w", err)
	}
	if err := tx.QueryRowContext(ctx, itemCategoryRelQuery).Scan(&dstRel); err != nil {
		return fmt.Errorf("hitung relasi item-kategori target: %w", err)
	}
	if srcRel != dstRel {
		return fmt.Errorf("relasi item-kategori tidak sama: sumber %d, target %d", srcRel, dstRel)
	}
	if dstRel != report.Copied["menu_items"] {
		return fmt.Errorf("relasi item-kategori target %d, menu_items tersalin %d",
			dstRel, report.Copied["menu_items"])
	}

	if len(m.ExcludedRSVP) > 0 {
		ids := make([]any, len(m.ExcludedRSVP))
		for i, e := range m.ExcludedRSVP {
			ids[i] = e.ID
		}
		var leaked int
		q := "SELECT COUNT(*) FROM reservations WHERE id IN (" +
			placeholders(len(m.ExcludedRSVP)) + ")"
		if err := tx.QueryRowContext(ctx, q, ids...).Scan(&leaked); err != nil {
			return fmt.Errorf("verifikasi reservasi diecualikan: %w", err)
		}
		if leaked != 0 {
			return fmt.Errorf("%d reservasi yang diecualikan manifest masih ada di target", leaked)
		}
	}
	return nil
}

func placeholders(n int) string {
	return strings.TrimSuffix(strings.Repeat("?,", n), ",")
}

func indexOf(cols []string, name string) int {
	for i, c := range cols {
		if c == name {
			return i
		}
	}
	return -1
}

// toInt64 mengubah nilai ID hasil scan SQLite apa pun bentuknya ke int64.
func toInt64(v any) int64 {
	switch x := v.(type) {
	case int64:
		return x
	case int:
		return int64(x)
	case float64:
		return int64(x)
	case string:
		n, _ := strconv.ParseInt(x, 10, 64)
		return n
	}
	return 0
}
