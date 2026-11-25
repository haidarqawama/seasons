package importer_test

import (
	"context"
	"crypto/sha256"
	"database/sql"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io"
	"os"
	"path/filepath"
	"sync/atomic"
	"testing"
	"time"

	"seasonscoffee/backend/internal/db"
	"seasonscoffee/backend/internal/importer"
	"seasonscoffee/backend/migrations/mariadb"
	"seasonscoffee/backend/seed"
)

var dbSeq atomic.Int64

// openTestMariaDB membuat database MariaDB terisolasi `seasons_test_<nano>`
// yang sudah dimigrasi. Cleanup LIFO: koneksi tes ditutup sebelum DROP
// berjalan (admin tetap terbuka untuk DROP). Server tak terjangkau = skip.
func openTestMariaDB(t *testing.T) *sql.DB {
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
	t.Cleanup(func() { _ = admin.Close() })

	name := fmt.Sprintf("seasons_test_%d", time.Now().UnixNano()+dbSeq.Add(1))
	if _, err := admin.ExecContext(ctx, "CREATE DATABASE "+name+" CHARACTER SET utf8mb4"); err != nil {
		t.Fatalf("buat database tes %s: %v", name, err)
	}

	conn, err := db.OpenMariaDB(host, port, user, pass, name)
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
	return conn
}

func testEnv(key, fallback string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return fallback
}

// fixtureCounts mengembalikan salinan jumlah baris fixture per tabel konten.
func fixtureCounts() map[string]int {
	return map[string]int{
		"site_settings":   2,
		"menu_categories": 2,
		"menu_items":      3,
		"galleries":       1,
		"reviews":         1,
		"admin_users":     1,
		"reservations":    9, // id 1–7 uji, id 8–9 tamu nyata
	}
}

// newSQLiteFixture membuat snapshot SQLite kecil dengan baris di semua tabel
// konten, reservasi uji id 1–7 plus tamu nyata id 8–9, dan schema_migrations
// SQLite (yang tidak boleh ikut tersalin).
func newSQLiteFixture(t *testing.T) string {
	t.Helper()
	path := filepath.Join(t.TempDir(), "snapshot.db")
	conn, err := sql.Open("sqlite", "file:"+path)
	if err != nil {
		t.Fatalf("buka fixture sqlite: %v", err)
	}
	defer conn.Close()

	stmts := []string{
		`CREATE TABLE site_settings (key TEXT PRIMARY KEY, value TEXT NOT NULL DEFAULT '')`,
		`CREATE TABLE menu_categories (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, slug TEXT NOT NULL UNIQUE, sort_order INTEGER NOT NULL DEFAULT 0, created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)`,
		`CREATE TABLE menu_items (id INTEGER PRIMARY KEY AUTOINCREMENT, category_id INTEGER NOT NULL, name TEXT NOT NULL, description TEXT NOT NULL DEFAULT '', price INTEGER NOT NULL DEFAULT 0, image_path TEXT NOT NULL DEFAULT '', is_recommended INTEGER NOT NULL DEFAULT 0, is_available INTEGER NOT NULL DEFAULT 1, sort_order INTEGER NOT NULL DEFAULT 0, created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)`,
		`CREATE TABLE galleries (id INTEGER PRIMARY KEY AUTOINCREMENT, image_path TEXT NOT NULL, label TEXT NOT NULL DEFAULT '', sort_order INTEGER NOT NULL DEFAULT 0, created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)`,
		`CREATE TABLE reviews (id INTEGER PRIMARY KEY AUTOINCREMENT, author TEXT NOT NULL, body TEXT NOT NULL, rating INTEGER NOT NULL DEFAULT 5, source TEXT NOT NULL DEFAULT '', is_published INTEGER NOT NULL DEFAULT 1, sort_order INTEGER NOT NULL DEFAULT 0, created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)`,
		`CREATE TABLE admin_users (id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT NOT NULL UNIQUE, password_hash TEXT NOT NULL, created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)`,
		`CREATE TABLE reservations (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, phone TEXT NOT NULL, party_size INTEGER NOT NULL, reserved_date TEXT NOT NULL, reserved_time TEXT NOT NULL, note TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'new', area TEXT NOT NULL DEFAULT '', created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)`,
		`CREATE TABLE schema_migrations (version TEXT PRIMARY KEY, applied_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)`,
		`INSERT INTO site_settings (key, value) VALUES ('open_hours', '09:00-21:00'), ('brand_name', 'Seasons Coffee')`,
		`INSERT INTO menu_categories (id, name, slug, sort_order, created_at, updated_at) VALUES
			(1, 'Kopi', 'kopi', 10, '2026-01-02 03:04:05', '2026-01-02 03:04:05'),
			(2, 'Makanan', 'makanan', 20, '2026-01-02 03:04:05', '2026-01-02 03:04:05')`,
		`INSERT INTO menu_items (id, category_id, name, description, price, is_recommended, is_available, sort_order, created_at, updated_at) VALUES
			(10, 1, 'Latte', 'Kopi susu', 30000, 1, 1, 10, '2026-01-02 03:04:05', '2026-01-02 03:04:05'),
			(11, 1, 'Es Kopi', 'Kopi es', 25000, 0, 1, 20, '2026-01-02 03:04:05', '2026-01-02 03:04:05'),
			(12, 2, 'Croissant', 'Roti mentega', 28000, 1, 1, 30, '2026-01-02 03:04:05', '2026-01-02 03:04:05')`,
		`INSERT INTO galleries (id, image_path, label, sort_order, created_at) VALUES (5, '/img/g1.jpg', 'Galeri 1', 10, '2026-01-02 03:04:05')`,
		`INSERT INTO reviews (id, author, body, rating, source, is_published, sort_order, created_at) VALUES (3, 'Budi', 'Enak sekali', 5, 'gmaps', 1, 10, '2026-01-02 03:04:05')`,
		`INSERT INTO admin_users (id, username, password_hash, created_at) VALUES (1, 'admin', '$2a$10$fixturehash', '2026-01-02 03:04:05')`,
		`INSERT INTO schema_migrations (version, applied_at) VALUES ('0001_init', '2026-01-02 03:04:05'), ('0002_reservations', '2026-01-02 03:04:05')`,
	}
	for i := 1; i <= 9; i++ {
		name := fmt.Sprintf("Tamu Uji %d", i)
		if i >= 8 {
			name = fmt.Sprintf("Tamu Nyata %d", i)
		}
		stmts = append(stmts, fmt.Sprintf(
			`INSERT INTO reservations (id, name, phone, party_size, reserved_date, reserved_time, note, status, area, created_at)
			 VALUES (%d, '%s', '08120000000%d', 2, '2026-02-01', '18:30', '', 'new', 'indoor', '2026-01-02 03:04:05')`,
			i, name, i))
	}

	for _, q := range stmts {
		if _, err := conn.Exec(q); err != nil {
			t.Fatalf("eksekusi fixture %q: %v", q, err)
		}
	}
	if err := conn.Close(); err != nil {
		t.Fatalf("tutup fixture: %v", err)
	}
	return path
}

func fileSHA256(t *testing.T, path string) string {
	t.Helper()
	f, err := os.Open(path)
	if err != nil {
		t.Fatalf("buka file %s: %v", path, err)
	}
	defer f.Close()
	h := sha256.New()
	if _, err := io.Copy(h, f); err != nil {
		t.Fatalf("hash file %s: %v", path, err)
	}
	return hex.EncodeToString(h.Sum(nil))
}

// contentCounts menghitung baris tiap tabel konten pada koneksi target.
func contentCounts(t *testing.T, conn *sql.DB) map[string]int {
	t.Helper()
	out := make(map[string]int, len(importer.ContentTables))
	for _, table := range importer.ContentTables {
		var n int
		if err := conn.QueryRowContext(context.Background(),
			"SELECT COUNT(*) FROM "+table).Scan(&n); err != nil {
			t.Fatalf("hitung target %s: %v", table, err)
		}
		out[table] = n
	}
	return out
}

func assertEmptyTarget(t *testing.T, conn *sql.DB) {
	t.Helper()
	for table, n := range contentCounts(t, conn) {
		if n != 0 {
			t.Errorf("target %s berisi %d baris, ingin 0", table, n)
		}
	}
}

// TestImportCopiesNonTestContent memastikan semua tabel konten tersalin
// dengan ID/relasi utuh, hanya reservasi di luar pengecualian manifest yang
// dipindahkan, dan file sumber tidak berubah (checksum sama sebelum/sesudah).
func TestImportCopiesNonTestContent(t *testing.T) {
	ctx := context.Background()
	srcPath := newSQLiteFixture(t)
	sumBefore := fileSHA256(t, srcPath)

	m, err := importer.NewManifest(srcPath, "local-canonical", []importer.ExcludedReservation{
		{ID: 1, Reason: "RSVP uji terverifikasi ID 1"},
	})
	if err != nil {
		t.Fatalf("buat manifest: %v", err)
	}

	conn := openTestMariaDB(t)
	src, err := importer.OpenReadOnly(srcPath)
	if err != nil {
		t.Fatalf("buka sumber read-only: %v", err)
	}
	defer src.Close()

	report, err := importer.Import(ctx, src, conn, m)
	if err != nil {
		t.Fatalf("import gagal: %v", err)
	}

	// Jumlah baris per tabel sesuai fixture kecuali reservasi (9 - 1).
	want := fixtureCounts()
	want["reservations"] = 8
	got := contentCounts(t, conn)
	for table, n := range want {
		if got[table] != n {
			t.Errorf("target %s = %d baris, ingin %d", table, got[table], n)
		}
	}
	if report.Copied["reservations"] != 8 {
		t.Errorf("report.Copied[reservations] = %d, ingin 8", report.Copied["reservations"])
	}
	if len(report.Excluded) != 1 || report.Excluded[0] != 1 {
		t.Errorf("report.Excluded = %v, ingin [1]", report.Excluded)
	}

	// ID dan relasi item→kategori persis seperti sumber.
	wantRel := map[int64]int64{10: 1, 11: 1, 12: 2}
	rows, err := conn.QueryContext(ctx, "SELECT id, category_id FROM menu_items")
	if err != nil {
		t.Fatalf("baca menu_items target: %v", err)
	}
	gotRel := map[int64]int64{}
	for rows.Next() {
		var id, cat int64
		if err := rows.Scan(&id, &cat); err != nil {
			rows.Close()
			t.Fatalf("scan menu_items: %v", err)
		}
		gotRel[id] = cat
	}
	rows.Close()
	if len(gotRel) != len(wantRel) {
		t.Errorf("menu_items target = %d baris, ingin %d", len(gotRel), len(wantRel))
	}
	for id, cat := range wantRel {
		if gotRel[id] != cat {
			t.Errorf("menu_items id %d category_id = %d, ingin %d", id, gotRel[id], cat)
		}
	}

	// Reservasi: id 1 diecualikan, id 2–9 tetap; tanpa penyaringan lain.
	wantIDs := map[int64]bool{}
	for id := int64(2); id <= 9; id++ {
		wantIDs[id] = true
	}
	rrows, err := conn.QueryContext(ctx, "SELECT id FROM reservations")
	if err != nil {
		t.Fatalf("baca reservasi target: %v", err)
	}
	for rrows.Next() {
		var id int64
		if err := rrows.Scan(&id); err != nil {
			rrows.Close()
			t.Fatalf("scan reservasi: %v", err)
		}
		if !wantIDs[id] {
			t.Errorf("reservasi id %d tidak seharusnya tersalin", id)
		}
		delete(wantIDs, id)
	}
	rrows.Close()
	for id := range wantIDs {
		t.Errorf("reservasi id %d hilang dari target", id)
	}

	// Tabel lain ikut tersalin dengan ID sama.
	var value string
	if err := conn.QueryRowContext(ctx,
		`SELECT `+"`value`"+` FROM site_settings WHERE `+"`key`"+` = 'brand_name'`).Scan(&value); err != nil {
		t.Fatalf("baca site_settings target: %v", err)
	}
	if value != "Seasons Coffee" {
		t.Errorf("site_settings brand_name = %q, ingin %q", value, "Seasons Coffee")
	}
	var adminName string
	if err := conn.QueryRowContext(ctx,
		`SELECT username FROM admin_users WHERE id = 1`).Scan(&adminName); err != nil {
		t.Fatalf("baca admin_users target: %v", err)
	}
	if adminName != "admin" {
		t.Errorf("admin_users id 1 = %q, ingin %q", adminName, "admin")
	}

	// schema_migrations SQLite tidak ikut tersalin (target hanya versi migrasi).
	var migCount int
	if err := conn.QueryRowContext(ctx,
		`SELECT COUNT(*) FROM schema_migrations`).Scan(&migCount); err != nil {
		t.Fatalf("hitung schema_migrations target: %v", err)
	}
	if migCount != 4 {
		t.Errorf("schema_migrations target = %d baris, ingin 4 (hanya migrasi MariaDB)", migCount)
	}

	// Foreign key menu_items ada di target.
	var fkCount int
	if err := conn.QueryRowContext(ctx, `
		SELECT COUNT(*) FROM information_schema.referential_constraints
		WHERE constraint_schema = DATABASE() AND table_name = 'menu_items'
		  AND delete_rule = 'CASCADE'`).Scan(&fkCount); err != nil {
		t.Fatalf("cek foreign key target: %v", err)
	}
	if fkCount != 1 {
		t.Errorf("foreign key menu_items = %d, ingin 1", fkCount)
	}

	if sumAfter := fileSHA256(t, srcPath); sumAfter != sumBefore {
		t.Errorf("checksum sumber berubah: sebelum %s, sesudah %s", sumBefore, sumAfter)
	}
}

// TestImportRejectsMismatchedSnapshot menguji dua ketidakcocokan manifest:
// checksum salah dan jumlah baris salah — keduanya gagal sebelum ada tulisan.
func TestImportRejectsMismatchedSnapshot(t *testing.T) {
	ctx := context.Background()
	srcPath := newSQLiteFixture(t)

	t.Run("checksum salah", func(t *testing.T) {
		m, err := importer.NewManifest(srcPath, "local-canonical", nil)
		if err != nil {
			t.Fatalf("buat manifest: %v", err)
		}
		m.SnapshotSHA256 = "0000000000000000000000000000000000000000000000000000000000000000"

		err = importer.VerifySource(srcPath, m)
		if err == nil {
			t.Fatal("VerifySource lolos dengan checksum salah, ingin error")
		}
		conn := openTestMariaDB(t)
		assertEmptyTarget(t, conn) // verifikasi gagal sebelum Import menyentuh target
	})

	t.Run("jumlah baris salah", func(t *testing.T) {
		m, err := importer.NewManifest(srcPath, "local-canonical", nil)
		if err != nil {
			t.Fatalf("buat manifest: %v", err)
		}
		m.RowCounts["reservations"]++ // manifest menjanjikan 10, sumber 9

		if err := importer.VerifySource(srcPath, m); err == nil {
			t.Fatal("VerifySource lolos dengan jumlah baris salah, ingin error")
		}

		conn := openTestMariaDB(t)
		src, err := importer.OpenReadOnly(srcPath)
		if err != nil {
			t.Fatalf("buka sumber: %v", err)
		}
		defer src.Close()

		if _, err := importer.Import(ctx, src, conn, m); err == nil {
			t.Fatal("Import lolos dengan jumlah baris salah, ingin error")
		}
		assertEmptyTarget(t, conn)
	})
}

// TestImportRejectsNonEmptyTarget memastikan target yang sudah berisi data
// menggagalkan import tanpa menimpa atau menggabung apa pun.
func TestImportRejectsNonEmptyTarget(t *testing.T) {
	ctx := context.Background()
	srcPath := newSQLiteFixture(t)

	m, err := importer.NewManifest(srcPath, "local-canonical", nil)
	if err != nil {
		t.Fatalf("buat manifest: %v", err)
	}

	conn := openTestMariaDB(t)
	if _, err := conn.ExecContext(ctx,
		`INSERT INTO site_settings (`+"`key`"+`, `+"`value`"+`) VALUES ('pre', 'filled')`); err != nil {
		t.Fatalf("isi target awal: %v", err)
	}

	src, err := importer.OpenReadOnly(srcPath)
	if err != nil {
		t.Fatalf("buka sumber: %v", err)
	}
	defer src.Close()

	if _, err := importer.Import(ctx, src, conn, m); err == nil {
		t.Fatal("Import lolos pada target terisi, ingin error fail-closed")
	}

	// Baris awal tidak berubah; tabel lain tetap kosong (tidak digabung).
	var value string
	if err := conn.QueryRowContext(ctx,
		`SELECT `+"`value`"+` FROM site_settings WHERE `+"`key`"+` = 'pre'`).Scan(&value); err != nil {
		t.Fatalf("baca site_settings: %v", err)
	}
	if value != "filled" {
		t.Errorf("site_settings pre = %q, ingin %q", value, "filled")
	}
	counts := contentCounts(t, conn)
	if counts["site_settings"] != 1 {
		t.Errorf("site_settings = %d baris, ingin 1", counts["site_settings"])
	}
	for _, table := range []string{"menu_categories", "menu_items", "galleries",
		"reviews", "admin_users", "reservations"} {
		if counts[table] != 0 {
			t.Errorf("target %s = %d baris, ingin 0 (tidak ada penggabungan)", table, counts[table])
		}
	}
}

// TestSeedAfterImportDoesNotDuplicate memastikan seed yang berjalan setelah
// import tidak menggandakan atau menimpa konten terimpor.
func TestSeedAfterImportDoesNotDuplicate(t *testing.T) {
	ctx := context.Background()
	srcPath := newSQLiteFixture(t)

	m, err := importer.NewManifest(srcPath, "local-canonical", nil)
	if err != nil {
		t.Fatalf("buat manifest: %v", err)
	}
	conn := openTestMariaDB(t)
	src, err := importer.OpenReadOnly(srcPath)
	if err != nil {
		t.Fatalf("buka sumber: %v", err)
	}
	if _, err := importer.Import(ctx, src, conn, m); err != nil {
		src.Close()
		t.Fatalf("import gagal: %v", err)
	}
	src.Close()

	before := contentCounts(t, conn)
	res, err := seed.Run(ctx, conn, "admin", "admin123")
	if err != nil {
		t.Fatalf("seed gagal: %v", err)
	}
	if res != (seed.Result{}) {
		t.Errorf("seed mengisi %+v, ingin semua nol karena tabel terisi", res)
	}

	after := contentCounts(t, conn)
	for _, table := range importer.ContentTables {
		if after[table] != before[table] {
			t.Errorf("seed mengubah %s: %d → %d", table, before[table], after[table])
		}
	}
	var brand string
	if err := conn.QueryRowContext(ctx,
		`SELECT `+"`value`"+` FROM site_settings WHERE `+"`key`"+` = 'brand_name'`).Scan(&brand); err != nil {
		t.Fatalf("baca site_settings: %v", err)
	}
	if brand != "Seasons Coffee" {
		t.Errorf("seed menimpa brand_name jadi %q", brand)
	}
	var items int
	if err := conn.QueryRowContext(ctx,
		`SELECT COUNT(*) FROM menu_items`).Scan(&items); err != nil {
		t.Fatalf("hitung menu_items: %v", err)
	}
	if items != 3 {
		t.Errorf("menu_items = %d, ingin 3 (tak digandakan seed)", items)
	}
}

// TestManifestLocalExcludesTestRSVPIDs memastikan manifest lokal canonical
// mengecualikan RSVP uji id 1–7 dengan alasan, sedangkan manifest sumber lain
// tidak otomatis memperoleh pengecualian itu.
func TestManifestLocalExcludesTestRSVPIDs(t *testing.T) {
	srcPath := newSQLiteFixture(t)

	var exclusions []importer.ExcludedReservation
	for id := int64(1); id <= 7; id++ {
		exclusions = append(exclusions, importer.ExcludedReservation{
			ID:     id,
			Reason: fmt.Sprintf("RSVP uji terverifikasi ID %d", id),
		})
	}

	local, err := importer.NewManifest(srcPath, "local-canonical", exclusions)
	if err != nil {
		t.Fatalf("buat manifest lokal: %v", err)
	}
	if len(local.ExcludedRSVP) != 7 {
		t.Fatalf("manifest lokal mengecualikan %d RSVP, ingin 7", len(local.ExcludedRSVP))
	}
	for i, e := range local.ExcludedRSVP {
		if e.ID != int64(i+1) {
			t.Errorf("eksklusi ke-%d id = %d, ingin %d", i, e.ID, i+1)
		}
		if e.Reason == "" {
			t.Errorf("eksklusi id %d tanpa alasan", e.ID)
		}
	}

	// Roundtrip lewat file JSON.
	localPath := filepath.Join(t.TempDir(), "local-manifest.json")
	data, err := json.Marshal(local)
	if err != nil {
		t.Fatalf("marshal manifest lokal: %v", err)
	}
	if err := os.WriteFile(localPath, data, 0o600); err != nil {
		t.Fatalf("tulis manifest lokal: %v", err)
	}
	loaded, err := importer.LoadManifest(localPath)
	if err != nil {
		t.Fatalf("LoadManifest lokal: %v", err)
	}
	if len(loaded.ExcludedRSVP) != 7 {
		t.Errorf("manifest lokal hasil load mengecualikan %d RSVP, ingin 7", len(loaded.ExcludedRSVP))
	}

	// Manifest untuk sumber lain tidak otomatis memakai pengecualian lokal.
	other := local
	other.SourceID = "prod-volume-snapshot"
	other.ExcludedRSVP = nil
	otherPath := filepath.Join(t.TempDir(), "other-manifest.json")
	data, err = json.Marshal(other)
	if err != nil {
		t.Fatalf("marshal manifest lain: %v", err)
	}
	if err := os.WriteFile(otherPath, data, 0o600); err != nil {
		t.Fatalf("tulis manifest lain: %v", err)
	}
	loadedOther, err := importer.LoadManifest(otherPath)
	if err != nil {
		t.Fatalf("LoadManifest sumber lain: %v", err)
	}
	if len(loadedOther.ExcludedRSVP) != 0 {
		t.Errorf("manifest sumber lain punya %d pengecualian, ingin 0", len(loadedOther.ExcludedRSVP))
	}

	// Eksklusi tanpa alasan dan duplikat ditolak.
	bad := local
	bad.ExcludedRSVP = []importer.ExcludedReservation{{ID: 1, Reason: " "}}
	if err := bad.Validate(); err == nil {
		t.Error("Validate lolos untuk eksklusi tanpa alasan, ingin error")
	}
	bad.ExcludedRSVP = []importer.ExcludedReservation{
		{ID: 3, Reason: "uji"},
		{ID: 3, Reason: "uji lagi"},
	}
	if err := bad.Validate(); err == nil {
		t.Error("Validate lolos untuk ID duplikat, ingin error")
	}
}
