package repository_test

import (
	"context"
	"database/sql"
	"fmt"
	"os"
	"testing"
	"time"

	"seasonscoffee/backend/internal/db"
	"seasonscoffee/backend/internal/model"
	"seasonscoffee/backend/internal/repository"
	"seasonscoffee/backend/migrations/mariadb"
)

// migratedTestMariaDB membuka database MariaDB terisolasi yang sudah dimigrasi.
// Database dibuat khusus untuk tes dan dihapus saat tes selesai.
// Bila server MariaDB tidak terjangkau, tes dilewati dengan pesan jelas.
func migratedTestMariaDB(t *testing.T) *sql.DB {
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

	if err := db.MigrateMariaDB(context.Background(), conn, mariadb.FS); err != nil {
		t.Fatalf("migrasi database tes: %v", err)
	}
	return conn
}

func testEnv(key, fallback string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return fallback
}

// TestSiteUpsertOnMariaDB memastikan Upsert memakai sintaks MariaDB:
// insert pertama sukses, upsert kedua meng-update (bukan error), dan All()
// mengembalikan nilai terakhir.
func TestSiteUpsertOnMariaDB(t *testing.T) {
	conn := migratedTestMariaDB(t)
	ctx := context.Background()
	repo := repository.NewSiteRepository(conn)

	if err := repo.Upsert(ctx, "hero_title", "A"); err != nil {
		t.Fatalf("upsert pertama (insert) gagal: %v", err)
	}
	if err := repo.Upsert(ctx, "hero_title", "B"); err != nil {
		t.Fatalf("upsert kedua (update) harus sukses, dapat error: %v", err)
	}

	all, err := repo.All(ctx)
	if err != nil {
		t.Fatalf("baca semua setting: %v", err)
	}
	if got := all["hero_title"]; got != "B" {
		t.Errorf("hero_title = %q, ingin nilai terakhir %q", got, "B")
	}

	n, err := repo.Count(ctx)
	if err != nil {
		t.Fatalf("hitung setting: %v", err)
	}
	if n != 1 {
		t.Errorf("jumlah baris = %d, ingin 1 (update, bukan duplikat)", n)
	}
}

// TestSiteUpsertManyOnMariaDB memastikan UpsertMany berjalan dalam satu
// transaksi dengan sintaks ON DUPLICATE KEY UPDATE MariaDB.
func TestSiteUpsertManyOnMariaDB(t *testing.T) {
	conn := migratedTestMariaDB(t)
	ctx := context.Background()
	repo := repository.NewSiteRepository(conn)

	seeds := []model.SiteSettingSeed{
		{Key: "brand_name", Value: "Seasons Coffee"},
		{Key: "tagline", Value: "Whatever the seasons"},
	}
	if err := repo.UpsertMany(ctx, seeds); err != nil {
		t.Fatalf("upsertMany pertama (insert) gagal: %v", err)
	}

	// Ulangi dengan nilai baru: harus meng-update, bukan error duplikat.
	seeds[0].Value = "Seasons Coffee Malang"
	if err := repo.UpsertMany(ctx, seeds); err != nil {
		t.Fatalf("upsertMany kedua (update) harus sukses, dapat error: %v", err)
	}

	all, err := repo.All(ctx)
	if err != nil {
		t.Fatalf("baca semua setting: %v", err)
	}
	if got := all["brand_name"]; got != "Seasons Coffee Malang" {
		t.Errorf("brand_name = %q, ingin %q", got, "Seasons Coffee Malang")
	}
	if got := all["tagline"]; got != "Whatever the seasons" {
		t.Errorf("tagline = %q, ingin %q", got, "Whatever the seasons")
	}

	n, err := repo.Count(ctx)
	if err != nil {
		t.Fatalf("hitung setting: %v", err)
	}
	if n != 2 {
		t.Errorf("jumlah baris = %d, ingin 2", n)
	}
}
