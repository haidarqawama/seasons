package db_test

import (
	"context"
	"database/sql"
	"fmt"
	"io/fs"
	"os"
	"testing"
	"time"

	"seasonscoffee/backend/internal/db"
	"seasonscoffee/backend/migrations/mariadb"
)

// openTestMariaDB membuka database MariaDB terisolasi yang kosong.
// Database dibuat khusus untuk tes dan dihapus saat tes selesai.
// Bila server MariaDB tidak terjangkau, tes dilewati dengan pesan jelas.
func openTestMariaDB(t *testing.T) *sql.DB {
	t.Helper()

	host := testEnv("TEST_DB_HOST", "127.0.0.1")
	port := testEnv("TEST_DB_PORT", "3306")
	user := testEnv("TEST_DB_USER", "root")
	pass := os.Getenv("TEST_DB_PASSWORD")

	admin, err := db.OpenMariaDB(host, port, user, pass, "")
	if err != nil {
		t.Skipf("server MariaDB tes tidak terjangkau: %v", err)
	}
	// Ditutup via t.Cleanup (LIFO) agar DROP DATABASE berjalan sebelumnya.
	t.Cleanup(func() { _ = admin.Close() })

	name := fmt.Sprintf("seasons_test_%d", time.Now().UnixNano())
	if _, err := admin.ExecContext(context.Background(),
		"CREATE DATABASE "+name+" CHARACTER SET utf8mb4"); err != nil {
		t.Fatalf("buat database tes %s: %v", name, err)
	}

	conn, err := db.OpenMariaDB(host, port, user, pass, name)
	if err != nil {
		_, _ = admin.ExecContext(context.Background(), "DROP DATABASE IF EXISTS "+name)
		t.Fatalf("buka database tes: %v", err)
	}
	t.Cleanup(func() {
		_ = conn.Close()
		if _, err := admin.ExecContext(context.Background(), "DROP DATABASE IF EXISTS "+name); err != nil {
			t.Errorf("hapus database tes %s: %v", name, err)
		}
	})
	return conn
}

func testEnv(key, fallback string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return fallback
}

// TestMigrateMariaDBIsIdempotent memastikan migrasi MariaDB dapat dijalankan
// dua kali tanpa error, semua tabel tersedia, dan versi tercatat tanpa duplikat.
func TestMigrateMariaDBIsIdempotent(t *testing.T) {
	conn := openTestMariaDB(t)
	ctx := context.Background()

	if err := db.MigrateMariaDB(ctx, conn, mariadb.FS); err != nil {
		t.Fatalf("migrasi pertama gagal: %v", err)
	}
	if err := db.MigrateMariaDB(ctx, conn, mariadb.FS); err != nil {
		t.Fatalf("migrasi ulang (rerun) gagal: %v", err)
	}

	// Semua tabel harus tersedia.
	wantTables := map[string]bool{
		"schema_migrations": true,
		"site_settings":     true,
		"menu_categories":   true,
		"menu_items":        true,
		"galleries":         true,
		"reviews":           true,
		"admin_users":       true,
		"reservations":      true,
		"device_tokens":     true,
		"critiques":         true,
		"critique_menus":    true,
	}
	got, err := tableSet(t, conn)
	if err != nil {
		t.Fatalf("baca daftar tabel: %v", err)
	}
	for table := range wantTables {
		if !got[table] {
			t.Errorf("tabel %q tidak ada", table)
		}
	}
	for table := range got {
		if !wantTables[table] {
			t.Errorf("tabel tak terduga %q", table)
		}
	}

	// Versi tercatat tanpa duplikat dan jumlahnya sesuai jumlah file migrasi.
	files, err := fs.Glob(mariadb.FS, "*.sql")
	if err != nil {
		t.Fatalf("baca daftar file migrasi: %v", err)
	}
	if len(files) != 5 {
		t.Errorf("jumlah file migrasi = %d, ingin 5", len(files))
	}
	var recorded int
	if err := conn.QueryRowContext(ctx,
		`SELECT COUNT(1) FROM schema_migrations`).Scan(&recorded); err != nil {
		t.Fatalf("hitung schema_migrations: %v", err)
	}
	if recorded != len(files) {
		t.Errorf("schema_migrations = %d baris, ingin %d (jumlah file .sql)",
			recorded, len(files))
	}

	var duplicates int
	if err := conn.QueryRowContext(ctx,
		`SELECT COUNT(1) FROM (
			SELECT version FROM schema_migrations
			GROUP BY version HAVING COUNT(1) > 1
		) d`).Scan(&duplicates); err != nil {
		t.Fatalf("cek versi duplikat: %v", err)
	}
	if duplicates != 0 {
		t.Errorf("ada %d versi duplikat di schema_migrations", duplicates)
	}
}

// TestMigrateMariaDBCreatesExpectedSchema memastikan skema mengikuti spesifikasi:
// indeks reservasi, foreign key kategori menu, dan kolom area tersedia.
func TestMigrateMariaDBCreatesExpectedSchema(t *testing.T) {
	conn := openTestMariaDB(t)
	ctx := context.Background()

	if err := db.MigrateMariaDB(ctx, conn, mariadb.FS); err != nil {
		t.Fatalf("migrasi gagal: %v", err)
	}

	// Indeks (category_id, sort_order) pada menu_items.
	var categoryIdx int
	err := conn.QueryRowContext(ctx,
		`SELECT COUNT(1) FROM information_schema.statistics
		 WHERE table_schema = DATABASE()
		   AND table_name = 'menu_items'
		   AND index_name = 'idx_menu_items_category'
		   AND seq_in_index IN (1, 2)`).Scan(&categoryIdx)
	if err != nil {
		t.Fatalf("cek indeks menu_items: %v", err)
	}
	if categoryIdx != 2 {
		t.Errorf("indeks idx_menu_items_category punya %d kolom, ingin 2", categoryIdx)
	}

	// Indeks (reserved_date, reserved_time, id) pada reservations.
	var reservationIdx int
	err = conn.QueryRowContext(ctx,
		`SELECT COUNT(1) FROM information_schema.statistics
		 WHERE table_schema = DATABASE()
		   AND table_name = 'reservations'
		   AND index_name = 'idx_reservations_date_time'
		   AND seq_in_index IN (1, 2, 3)`).Scan(&reservationIdx)
	if err != nil {
		t.Fatalf("cek indeks reservations: %v", err)
	}
	if reservationIdx != 3 {
		t.Errorf("indeks idx_reservations_date_time punya %d kolom, ingin 3", reservationIdx)
	}

	// Foreign key kategori menu dengan cascade.
	var fkCount int
	err = conn.QueryRowContext(ctx,
		`SELECT COUNT(1) FROM information_schema.referential_constraints
		 WHERE constraint_schema = DATABASE()
		   AND table_name = 'menu_items'
		   AND delete_rule = 'CASCADE'`).Scan(&fkCount)
	if err != nil {
		t.Fatalf("cek foreign key: %v", err)
	}
	if fkCount != 1 {
		t.Errorf("foreign key cascade pada menu_items = %d, ingin 1", fkCount)
	}

	// Kolom area pada reservations.
	var areaCount int
	err = conn.QueryRowContext(ctx,
		`SELECT COUNT(1) FROM information_schema.columns
		 WHERE table_schema = DATABASE()
		   AND table_name = 'reservations'
		   AND column_name = 'area'`).Scan(&areaCount)
	if err != nil {
		t.Fatalf("cek kolom area: %v", err)
	}
	if areaCount != 1 {
		t.Errorf("kolom area pada reservations tidak ada")
	}

	// Foreign key cascade pada critique_menus.
	var critiqueFkCount int
	err = conn.QueryRowContext(ctx,
		`SELECT COUNT(1) FROM information_schema.referential_constraints
		 WHERE constraint_schema = DATABASE()
		   AND table_name = 'critique_menus'
		   AND delete_rule = 'CASCADE'`).Scan(&critiqueFkCount)
	if err != nil {
		t.Fatalf("cek foreign key critique_menus: %v", err)
	}
	if critiqueFkCount != 1 {
		t.Errorf("foreign key cascade pada critique_menus = %d, ingin 1", critiqueFkCount)
	}

	// Kolom menu_name pada critiques harus sudah di-drop.
	var menuNameCount int
	err = conn.QueryRowContext(ctx,
		`SELECT COUNT(1) FROM information_schema.columns
		 WHERE table_schema = DATABASE()
		   AND table_name = 'critiques'
		   AND column_name = 'menu_name'`).Scan(&menuNameCount)
	if err != nil {
		t.Fatalf("cek kolom menu_name pada critiques: %v", err)
	}
	if menuNameCount != 0 {
		t.Errorf("kolom menu_name pada critiques masih ada (%d kolom)", menuNameCount)
	}
}

func tableSet(t *testing.T, conn *sql.DB) (map[string]bool, error) {
	t.Helper()
	rows, err := conn.Query(
		`SELECT table_name FROM information_schema.tables
		 WHERE table_schema = DATABASE() AND table_type = 'BASE TABLE'`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	out := map[string]bool{}
	for rows.Next() {
		var name string
		if err := rows.Scan(&name); err != nil {
			return nil, err
		}
		out[name] = true
	}
	return out, rows.Err()
}
