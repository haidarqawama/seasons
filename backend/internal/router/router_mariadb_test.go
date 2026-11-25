package router_test

import (
	"context"
	"database/sql"
	"encoding/json"
	"fmt"
	"net/http"
	"os"
	"testing"
	"time"

	"seasonscoffee/backend/internal/config"
	"seasonscoffee/backend/internal/db"
	"seasonscoffee/backend/internal/handler"
	"seasonscoffee/backend/internal/repository"
	"seasonscoffee/backend/internal/router"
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

// newMariaDBTestServer membangun handler dan router di atas koneksi MariaDB
// yang sudah dimigrasi. Mengembalikan handler beserta koneksi-nya agar tes
// dapat menutup koneksi sebelum request dikirim.
func newMariaDBTestServer(t *testing.T) (http.Handler, *sql.DB) {
	t.Helper()

	cfg := &config.Config{
		Port:          "0",
		JWTSecret:     "test-secret",
		JWTTTL:        time.Hour,
		CORSOrigins:   []string{"http://localhost:3000"},
		SeedOnStart:   false,
		AdminUsername: "admin",
		AdminPassword: "admin123",
	}

	conn := migratedTestMariaDB(t)

	h := handler.New(handler.Deps{
		Config:       cfg,
		Logger:       discardLogger(),
		Site:         repository.NewSiteRepository(conn),
		Menu:         repository.NewMenuRepository(conn),
		Gallery:      repository.NewGalleryRepository(conn),
		Reviews:      repository.NewReviewRepository(conn),
		Admins:       repository.NewAdminRepository(conn),
		Reservations: repository.NewReservationRepository(conn),
		Devices:      repository.NewDeviceRepository(conn),
		Critiques:    repository.NewCritiqueRepository(conn),
	})
	return router.New(router.Options{Config: cfg, Logger: discardLogger(), Handler: h}), conn
}

// TestCreateReservationReportsDBFailure memastikan kegagalan koneksi database
// saat submit RSVP dilaporkan sebagai error, bukan submit sukses.
// Satu POST saja karena handler memakai batas 5 request/menit per IP.
func TestCreateReservationReportsDBFailure(t *testing.T) {
	h, conn := newMariaDBTestServer(t)

	// Tutup koneksi DB sebelum request: insert reservasi pasti gagal.
	if err := conn.Close(); err != nil {
		t.Fatalf("tutup koneksi database: %v", err)
	}

	body := map[string]any{
		"name":          "Budi",
		"phone":         "08123",
		"party_size":    4,
		"reserved_date": time.Now().AddDate(0, 0, 1).Format("2006-01-02"),
		"reserved_time": "18:30",
		"area":          "Indoor",
		"note":          "koneksi DB ditutup",
	}
	rec := postJSON(t, h, "/api/v1/reservations", body, nil)

	if rec.Code >= 200 && rec.Code < 300 {
		t.Fatalf("status %d tidak boleh 2xx saat DB gagal; body %s", rec.Code, rec.Body.String())
	}

	// Body harus berupa payload error, bukan objek reservasi sukses.
	var payload struct {
		Error string `json:"error"`
		ID    int64  `json:"id"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &payload); err != nil {
		t.Fatalf("decode body: %v (body=%s)", err, rec.Body.String())
	}
	if payload.Error == "" {
		t.Errorf("body tidak memuat pesan error: %s", rec.Body.String())
	}
	if payload.ID != 0 {
		t.Errorf("body memuat id reservasi %d, seharusnya tidak ada objek sukses", payload.ID)
	}
}
