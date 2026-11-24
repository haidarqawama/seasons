package db_test

import (
	"context"
	"database/sql"
	"fmt"
	"os"
	"strings"
	"testing"
	"time"

	"seasonscoffee/backend/internal/db"
	"seasonscoffee/backend/migrations/mariadb"
)

// openRecoveryDB membuat database terisolasi `seasons_test_<nano>` yang sudah
// dimigrasi, plus closure untuk membuka ulang pool lewat db.OpenMariaDB
// (jalur yang sama dengan startup server). Cleanup LIFO: semua pool ditutup
// sebelum DROP berjalan; server tak terjangkau = skip.
func openRecoveryDB(t *testing.T) (conn *sql.DB, reopen func() *sql.DB) {
	t.Helper()
	ctx := context.Background()

	host := testEnv("TEST_DB_HOST", "127.0.0.1")
	port := testEnv("TEST_DB_PORT", "3306")
	user := testEnv("TEST_DB_USER", "root")
	pass := os.Getenv("TEST_DB_PASSWORD")

	admin, err := db.OpenMariaDB(host, port, user, pass, "")
	if err != nil {
		t.Skipf("server MariaDB tes tidak terjangkau: %v", err)
	}
	t.Cleanup(func() { _ = admin.Close() }) // registrasi pertama → jalan terakhir

	name := fmt.Sprintf("seasons_test_%d", time.Now().UnixNano())
	if _, err := admin.ExecContext(ctx, "CREATE DATABASE "+name+" CHARACTER SET utf8mb4"); err != nil {
		t.Fatalf("buat database tes %s: %v", name, err)
	}
	conn, err = db.OpenMariaDB(host, port, user, pass, name)
	if err != nil {
		_, _ = admin.ExecContext(ctx, "DROP DATABASE IF EXISTS "+name)
		t.Fatalf("buka database tes: %v", err)
	}
	t.Cleanup(func() {
		_ = conn.Close()
		if _, err := admin.ExecContext(ctx, "DROP DATABASE IF EXISTS "+name); err != nil {
			t.Errorf("hapus database tes %s: %v", name, err)
		}
	})

	if err := db.MigrateMariaDB(ctx, conn, mariadb.FS); err != nil {
		t.Fatalf("migrasi database tes: %v", err)
	}

	reopen = func() *sql.DB {
		c, err := db.OpenMariaDB(host, port, user, pass, name)
		if err != nil {
			t.Fatalf("buka ulang database tes: %v", err)
		}
		t.Cleanup(func() { _ = c.Close() }) // registrasi belakangan → jalan lebih awal
		return c
	}
	return conn, reopen
}

// TestRecoveryReservationSurvivesRestart membuktikan AC-006 butir (a): RSVP
// yang ditulis ke MariaDB tetap ada — area, telepon, tanggal, waktu identik —
// setelah pool ditutup dan dibuka ulang lewat jalur startup (db.OpenMariaDB).
// Simulasi restart API: tutup koneksi, buka lagi, baca ulang baris yang sama.
func TestRecoveryReservationSurvivesRestart(t *testing.T) {
	conn, reopen := openRecoveryDB(t)
	ctx := context.Background()

	const (
		wantArea  = "outdoor"
		wantPhone = "081234567890"
		wantDate  = "2026-12-24"
		wantTime  = "18:30"
	)
	res, err := conn.ExecContext(ctx,
		`INSERT INTO reservations (name, phone, party_size, reserved_date, reserved_time, area)
		 VALUES ('Uji Pemulihan', ?, 2, ?, ?, ?)`,
		wantPhone, wantDate, wantTime, wantArea)
	if err != nil {
		t.Fatalf("tulis reservasi: %v", err)
	}
	id, err := res.LastInsertId()
	if err != nil {
		t.Fatalf("baca id reservasi: %v", err)
	}

	// Restart: tutup pool lalu buka ulang lewat db.OpenMariaDB.
	if err := conn.Close(); err != nil {
		t.Fatalf("tutup pool: %v", err)
	}
	conn2 := reopen()

	var gotArea, gotPhone, gotDate, gotTime string
	if err := conn2.QueryRowContext(ctx,
		`SELECT area, phone, reserved_date, reserved_time FROM reservations WHERE id = ?`,
		id).Scan(&gotArea, &gotPhone, &gotDate, &gotTime); err != nil {
		t.Fatalf("baca reservasi setelah buka ulang: %v", err)
	}
	if gotArea != wantArea || gotPhone != wantPhone || gotDate != wantDate || gotTime != wantTime {
		t.Errorf("reservasi berubah setelah restart: area=%q phone=%q date=%q time=%q, ingin %q %q %q %q",
			gotArea, gotPhone, gotDate, gotTime, wantArea, wantPhone, wantDate, wantTime)
	}
}

// TestOpenMariaDBDeadHostFailsClosed membuktikan AC-006 butir (b): koneksi ke
// host/port mati mengembalikan error — tidak ada fallback diam-diam ke SQLite.
func TestOpenMariaDBDeadHostFailsClosed(t *testing.T) {
	conn, err := db.OpenMariaDB("127.0.0.1", "1", "nobody", "invalid", "seasons")
	if err == nil {
		_ = conn.Close()
		t.Fatal("OpenMariaDB ke port mati lolos, ingin error fail-closed")
	}
	if conn != nil {
		t.Errorf("OpenMariaDB mengembalikan pool meskipun ping gagal: %v", err)
	}
}

// TestServerStartupPathHasNoSQLiteOpen membuktikan AC-006 butir (c): jalur
// startup server tidak memanggil pembuka SQLite. Pemeriksaan statis atas
// source main.go (komentar pelengkap): perilaku fail-closed koneksi sudah
// dibuktikan TestOpenMariaDBDeadHostFailsClosed; grep ini menangkap regresi
// refactor yang menyisipkan db.Open/sql.Open("sqlite") ke entrypoint.
func TestServerStartupPathHasNoSQLiteOpen(t *testing.T) {
	data, err := os.ReadFile("../../main.go")
	if err != nil {
		t.Fatalf("baca backend/main.go: %v", err)
	}
	src := string(data)
	if !strings.Contains(src, "db.OpenMariaDB(") {
		t.Error("main.go tidak memanggil db.OpenMariaDB — jalur startup tak terdeteksi")
	}
	if strings.Contains(src, "db.Open(") {
		t.Error("main.go memanggil db.Open (SQLite) — fallback diam-diam di entrypoint")
	}
	if strings.Contains(src, `sql.Open("sqlite"`) {
		t.Error(`main.go membuka driver sqlite langsung — fallback diam-diam di entrypoint`)
	}
}
