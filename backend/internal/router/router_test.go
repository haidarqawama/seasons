package router_test

import (
	"bytes"
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"seasonscoffee/backend/internal/config"
	"seasonscoffee/backend/internal/db"
	"seasonscoffee/backend/internal/handler"
	"seasonscoffee/backend/internal/repository"
	"seasonscoffee/backend/internal/router"
	"seasonscoffee/backend/migrations"
	"seasonscoffee/backend/seed"
)

// newTestServer menyiapkan server lengkap dengan database SQLite sementara.
func newTestServer(t *testing.T) http.Handler {
	t.Helper()

	cfg := &config.Config{
		Port:          "0",
		DBPath:        t.TempDir() + "/test.db",
		JWTSecret:     "test-secret",
		JWTTTL:        time.Hour,
		CORSOrigins:   []string{"http://localhost:3000"},
		SeedOnStart:   true,
		AdminUsername: "admin",
		AdminPassword: "admin123",
	}

	conn, err := db.Open(cfg.DBPath)
	if err != nil {
		t.Fatalf("buka database: %v", err)
	}
	t.Cleanup(func() { _ = conn.Close() })

	ctx := context.Background()
	if err := db.Migrate(ctx, conn, migrations.FS); err != nil {
		t.Fatalf("migrasi: %v", err)
	}
	if _, err := seed.Run(ctx, conn, cfg.AdminUsername, cfg.AdminPassword); err != nil {
		t.Fatalf("seed: %v", err)
	}

	h := handler.New(handler.Deps{
		Config:  cfg,
		Logger:  discardLogger(),
		Site:    repository.NewSiteRepository(conn),
		Menu:    repository.NewMenuRepository(conn),
		Gallery: repository.NewGalleryRepository(conn),
		Reviews: repository.NewReviewRepository(conn),
		Admins:  repository.NewAdminRepository(conn),
	})
	return router.New(router.Options{Config: cfg, Logger: discardLogger(), Handler: h})
}

func doRequest(t *testing.T, h http.Handler, method, path, token string, body any) *httptest.ResponseRecorder {
	t.Helper()

	var payload []byte
	if body != nil {
		var err error
		payload, err = json.Marshal(body)
		if err != nil {
			t.Fatalf("marshal body: %v", err)
		}
	}

	req := httptest.NewRequest(method, path, bytes.NewReader(payload))
	if body != nil {
		req.Header.Set("Content-Type", "application/json")
	}
	if token != "" {
		req.Header.Set("Authorization", "Bearer "+token)
	}

	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, req)
	return rec
}

func decodeBody[T any](t *testing.T, rec *httptest.ResponseRecorder) T {
	t.Helper()
	var out T
	if err := json.Unmarshal(rec.Body.Bytes(), &out); err != nil {
		t.Fatalf("decode body: %v (body=%s)", err, rec.Body.String())
	}
	return out
}

func login(t *testing.T, h http.Handler, username, password string) (string, *httptest.ResponseRecorder) {
	t.Helper()
	rec := doRequest(t, h, http.MethodPost, "/api/v1/auth/login", "",
		map[string]string{"username": username, "password": password})
	if rec.Code != http.StatusOK {
		return "", rec
	}
	token := decodeBody[struct {
		Token string `json:"token"`
	}](t, rec).Token
	return token, rec
}

func TestHealthAndSiteSettings(t *testing.T) {
	h := newTestServer(t)

	if rec := doRequest(t, h, http.MethodGet, "/api/v1/health", "", nil); rec.Code != http.StatusOK {
		t.Fatalf("health: status %d, body %s", rec.Code, rec.Body.String())
	}

	rec := doRequest(t, h, http.MethodGet, "/api/v1/site", "", nil)
	if rec.Code != http.StatusOK {
		t.Fatalf("site: status %d, body %s", rec.Code, rec.Body.String())
	}
	settings := decodeBody[map[string]string](t, rec)
	want := map[string]string{
		"brand_name": "Seasons Coffee Malang",
		"tagline":    "Whatever the seasons, we create a reason",
	}
	for key, value := range want {
		if settings[key] != value {
			t.Errorf("site setting %q = %q, ingin %q", key, settings[key], value)
		}
	}
	if settings["alamat"] == "" || settings["instagram"] == "" || settings["grabfood"] == "" || settings["maps"] == "" {
		t.Errorf("site settings wajib belum terisi lengkap: %v", settings)
	}
}

func TestPublicMenuNested(t *testing.T) {
	h := newTestServer(t)

	rec := doRequest(t, h, http.MethodGet, "/api/v1/menu", "", nil)
	if rec.Code != http.StatusOK {
		t.Fatalf("menu: status %d, body %s", rec.Code, rec.Body.String())
	}

	type item struct {
		Name          string `json:"name"`
		Price         int    `json:"price"`
		IsRecommended bool   `json:"is_recommended"`
		IsAvailable   bool   `json:"is_available"`
	}
	type category struct {
		Name  string `json:"name"`
		Slug  string `json:"slug"`
		Items []item `json:"items"`
	}
	body := decodeBody[struct {
		Categories []category `json:"categories"`
	}](t, rec)

	if len(body.Categories) != 11 {
		t.Fatalf("jumlah kategori = %d, ingin 11", len(body.Categories))
	}

	total := 0
	recommended := 0
	for _, c := range body.Categories {
		if len(c.Items) == 0 {
			t.Errorf("kategori %q tidak punya item", c.Name)
		}
		for _, it := range c.Items {
			total++
			if !it.IsAvailable {
				t.Errorf("item %q pada endpoint publik seharusnya tersedia", it.Name)
			}
			if it.Price <= 0 {
				t.Errorf("item %q punya harga tidak valid: %d", it.Name, it.Price)
			}
			if it.IsRecommended {
				recommended++
			}
		}
	}
	if total != 47 {
		t.Errorf("total item = %d, ingin 47", total)
	}
	if recommended != 12 {
		t.Errorf("jumlah item recommended = %d, ingin 12", recommended)
	}
}

func TestPublicReviewsAndGallery(t *testing.T) {
	h := newTestServer(t)

	rec := doRequest(t, h, http.MethodGet, "/api/v1/reviews", "", nil)
	if rec.Code != http.StatusOK {
		t.Fatalf("reviews: status %d, body %s", rec.Code, rec.Body.String())
	}
	reviews := decodeBody[struct {
		Items []struct {
			Author string `json:"author"`
			Body   string `json:"body"`
			Rating int    `json:"rating"`
		} `json:"items"`
	}](t, rec)
	if len(reviews.Items) != 2 {
		t.Fatalf("jumlah review = %d, ingin 2", len(reviews.Items))
	}
	for _, rv := range reviews.Items {
		if rv.Author == "" || rv.Body == "" || rv.Rating < 1 || rv.Rating > 5 {
			t.Errorf("review tidak valid: %+v", rv)
		}
	}

	rec = doRequest(t, h, http.MethodGet, "/api/v1/gallery", "", nil)
	if rec.Code != http.StatusOK {
		t.Fatalf("gallery: status %d, body %s", rec.Code, rec.Body.String())
	}
}

func TestAdminRoutesRequireToken(t *testing.T) {
	h := newTestServer(t)

	for _, path := range []string{
		"/api/v1/admin/site",
		"/api/v1/admin/menu/categories",
		"/api/v1/admin/menu/items",
		"/api/v1/admin/gallery",
		"/api/v1/admin/reviews",
		"/api/v1/admin/me",
	} {
		rec := doRequest(t, h, http.MethodGet, path, "", nil)
		if rec.Code != http.StatusUnauthorized {
			t.Errorf("%s tanpa token: status %d, ingin 401", path, rec.Code)
		}
	}

	if rec := doRequest(t, h, http.MethodGet, "/api/v1/admin/site", "token-palsu", nil); rec.Code != http.StatusUnauthorized {
		t.Errorf("token palsu: status %d, ingin 401", rec.Code)
	}
}

func TestLoginAndAdminFlow(t *testing.T) {
	h := newTestServer(t)

	if rec := doRequest(t, h, http.MethodPost, "/api/v1/auth/login", "",
		map[string]string{"username": "admin", "password": "salah"}); rec.Code != http.StatusUnauthorized {
		t.Fatalf("login password salah: status %d, ingin 401", rec.Code)
	}

	token, rec := login(t, h, "admin", "admin123")
	if token == "" {
		t.Fatalf("login gagal: status %d, body %s", rec.Code, rec.Body.String())
	}

	if rec := doRequest(t, h, http.MethodGet, "/api/v1/admin/me", token, nil); rec.Code != http.StatusOK {
		t.Fatalf("admin/me: status %d, body %s", rec.Code, rec.Body.String())
	}

	// Update site settings lewat admin.
	rec = doRequest(t, h, http.MethodPut, "/api/v1/admin/site", token,
		map[string]string{"tagline": "Kopi untuk semua musim"})
	if rec.Code != http.StatusOK {
		t.Fatalf("update site: status %d, body %s", rec.Code, rec.Body.String())
	}
	rec = doRequest(t, h, http.MethodGet, "/api/v1/site", "", nil)
	if got := decodeBody[map[string]string](t, rec)["tagline"]; got != "Kopi untuk semua musim" {
		t.Errorf("tagline publik = %q, ingin hasil update admin", got)
	}

	// Buat kategori, item, lalu hapus kategori (cascade item).
	rec = doRequest(t, h, http.MethodPost, "/api/v1/admin/menu/categories", token,
		map[string]any{"name": "Seasonal Test", "sort_order": 999})
	if rec.Code != http.StatusCreated {
		t.Fatalf("buat kategori: status %d, body %s", rec.Code, rec.Body.String())
	}
	category := decodeBody[struct {
		ID   int64  `json:"id"`
		Slug string `json:"slug"`
	}](t, rec)
	if category.Slug != "seasonal-test" {
		t.Errorf("slug otomatis = %q, ingin seasonal-test", category.Slug)
	}

	rec = doRequest(t, h, http.MethodPost, "/api/v1/admin/menu/items", token,
		map[string]any{"category_id": category.ID, "name": "Uji Coba", "price": 21000})
	if rec.Code != http.StatusCreated {
		t.Fatalf("buat item: status %d, body %s", rec.Code, rec.Body.String())
	}
	item := decodeBody[struct {
		ID          int64 `json:"id"`
		IsAvailable bool  `json:"is_available"`
	}](t, rec)
	if !item.IsAvailable {
		t.Error("item baru seharusnya default tersedia")
	}

	// Item untuk kategori yang tidak ada harus ditolak.
	rec = doRequest(t, h, http.MethodPost, "/api/v1/admin/menu/items", token,
		map[string]any{"category_id": 999999, "name": "Salah Kategori", "price": 10000})
	if rec.Code != http.StatusBadRequest {
		t.Errorf("item dengan category_id tidak ada: status %d, ingin 400", rec.Code)
	}

	rec = doRequest(t, h, http.MethodPut, "/api/v1/admin/menu/items/"+itoa(item.ID), token,
		map[string]any{"is_available": false, "price": 22000})
	if rec.Code != http.StatusOK {
		t.Fatalf("ubah item: status %d, body %s", rec.Code, rec.Body.String())
	}

	// Item yang tidak tersedia tidak boleh muncul di endpoint publik.
	rec = doRequest(t, h, http.MethodGet, "/api/v1/menu", "", nil)
	menuBody := decodeBody[struct {
		Categories []struct {
			Slug  string `json:"slug"`
			Items []struct {
				Name string `json:"name"`
			} `json:"items"`
		} `json:"categories"`
	}](t, rec)
	for _, c := range menuBody.Categories {
		if c.Slug != "seasonal-test" {
			continue
		}
		if len(c.Items) != 0 {
			t.Errorf("kategori baru seharusnya belum tampil itemnya di publik, dapat %d item", len(c.Items))
		}
	}

	rec = doRequest(t, h, http.MethodDelete, "/api/v1/admin/menu/categories/"+itoa(category.ID), token, nil)
	if rec.Code != http.StatusNoContent {
		t.Fatalf("hapus kategori: status %d, body %s", rec.Code, rec.Body.String())
	}
	rec = doRequest(t, h, http.MethodDelete, "/api/v1/admin/menu/categories/"+itoa(category.ID), token, nil)
	if rec.Code != http.StatusNotFound {
		t.Errorf("hapus kategori dua kali: status %d, ingin 404", rec.Code)
	}
}

func TestCORSPreflightAndNotFound(t *testing.T) {
	h := newTestServer(t)

	req := httptest.NewRequest(http.MethodOptions, "/api/v1/site", nil)
	req.Header.Set("Origin", "http://localhost:3000")
	req.Header.Set("Access-Control-Request-Method", "GET")
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, req)
	if rec.Code != http.StatusNoContent {
		t.Fatalf("preflight: status %d, ingin 204", rec.Code)
	}
	if got := rec.Header().Get("Access-Control-Allow-Origin"); got != "http://localhost:3000" {
		t.Errorf("Access-Control-Allow-Origin = %q", got)
	}

	if rec := doRequest(t, h, http.MethodGet, "/api/v1/tidak-ada", "", nil); rec.Code != http.StatusNotFound {
		t.Errorf("route tidak dikenal: status %d, ingin 404", rec.Code)
	}
}
