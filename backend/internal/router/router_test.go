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
	"seasonscoffee/backend/internal/middleware"
	"seasonscoffee/backend/internal/model"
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
		JWTSecret:     "test-secret",
		JWTTTL:        time.Hour,
		CORSOrigins:   []string{"http://localhost:3000"},
		SeedOnStart:   true,
		AdminUsername: "admin",
		AdminPassword: "admin123",
	}

	conn, err := db.Open(t.TempDir() + "/test.db")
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
		Config:       cfg,
		Logger:       discardLogger(),
		Site:         repository.NewSiteRepository(conn),
		Menu:         repository.NewMenuRepository(conn),
		Gallery:      repository.NewGalleryRepository(conn),
		Reviews:      repository.NewReviewRepository(conn),
		Admins:       repository.NewAdminRepository(conn),
		Reservations: repository.NewReservationRepository(conn),
		Devices:      repository.NewDeviceRepository(conn),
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

// postJSON mengirim POST JSON dengan header tambahan opsional (mis. X-Forwarded-For).
func postJSON(t *testing.T, h http.Handler, path string, body any, headers map[string]string) *httptest.ResponseRecorder {
	t.Helper()

	payload, err := json.Marshal(body)
	if err != nil {
		t.Fatalf("marshal body: %v", err)
	}
	req := httptest.NewRequest(http.MethodPost, path, bytes.NewReader(payload))
	req.Header.Set("Content-Type", "application/json")
	for key, value := range headers {
		req.Header.Set(key, value)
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
		"/api/v1/admin/devices",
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

func TestCreateReservation(t *testing.T) {
	h := newTestServer(t)
	tomorrow := time.Now().AddDate(0, 0, 1).Format("2006-01-02")

	validBody := func() map[string]any {
		return map[string]any{
			"name":          "Budi",
			"phone":         "08123",
			"party_size":    4,
			"reserved_date": tomorrow,
			"reserved_time": "18:30",
			"area":          "Indoor",
			"note":          "dekat jendela",
		}
	}

	// Kasus valid → 201 + objek reservation utuh.
	rec := postJSON(t, h, "/api/v1/reservations", validBody(), nil)
	if rec.Code != http.StatusCreated {
		t.Fatalf("reservasi valid: status %d, ingin 201, body %s", rec.Code, rec.Body.String())
	}
	created := decodeBody[model.Reservation](t, rec)
	if created.ID <= 0 {
		t.Errorf("id = %d, ingin > 0", created.ID)
	}
	if created.Status != "new" {
		t.Errorf("status = %q, ingin new", created.Status)
	}
	if created.CreatedAt.IsZero() {
		t.Error("created_at harus terisi")
	}

	// Validasi gagal → 400.
	invalid := []struct {
		name string
		body map[string]any
	}{
		{"nama kosong", map[string]any{"name": "  ", "phone": "08123", "party_size": 4, "reserved_date": tomorrow, "reserved_time": "18:30", "area": "Indoor"}},
		{"phone kosong", map[string]any{"name": "Budi", "phone": "", "party_size": 4, "reserved_date": tomorrow, "reserved_time": "18:30", "area": "Indoor"}},
		{"party_size 0", map[string]any{"name": "Budi", "phone": "08123", "party_size": 0, "reserved_date": tomorrow, "reserved_time": "18:30", "area": "Indoor"}},
		{"party_size 51", map[string]any{"name": "Budi", "phone": "08123", "party_size": 51, "reserved_date": tomorrow, "reserved_time": "18:30", "area": "Indoor"}},
		{"tanggal lampau", map[string]any{"name": "Budi", "phone": "08123", "party_size": 4, "reserved_date": "2020-01-01", "reserved_time": "18:30", "area": "Indoor"}},
		{"jam tidak valid", map[string]any{"name": "Budi", "phone": "08123", "party_size": 4, "reserved_date": tomorrow, "reserved_time": "25:99", "area": "Indoor"}},
		{"jam lewat 23.00", map[string]any{"name": "Budi", "phone": "08123", "party_size": 4, "reserved_date": tomorrow, "reserved_time": "23:30", "area": "Indoor"}},
		{"jam 00.00 lewat batas", map[string]any{"name": "Budi", "phone": "08123", "party_size": 4, "reserved_date": tomorrow, "reserved_time": "00:30", "area": "Indoor"}},
		{"area kosong", map[string]any{"name": "Budi", "phone": "08123", "party_size": 4, "reserved_date": tomorrow, "reserved_time": "18:30", "area": ""}},
		{"area tidak valid", map[string]any{"name": "Budi", "phone": "08123", "party_size": 4, "reserved_date": tomorrow, "reserved_time": "18:30", "area": "Rooftop"}},
		{"kurang dari 1 jam ke depan", map[string]any{"name": "Budi", "phone": "08123", "party_size": 4, "reserved_date": time.Now().Add(30 * time.Minute).Format("2006-01-02"), "reserved_time": time.Now().Add(30 * time.Minute).Format("15:04"), "area": "Indoor"}},
	}
	for _, tc := range invalid {
		if rec := postJSON(t, h, "/api/v1/reservations", tc.body, nil); rec.Code != http.StatusBadRequest {
			t.Errorf("%s: status %d, ingin 400, body %s", tc.name, rec.Code, rec.Body.String())
		}
	}

	// Rate limit: 5 request/menit per IP lewat X-Forwarded-For.
	for i := 0; i < 5; i++ {
		rec := postJSON(t, h, "/api/v1/reservations", validBody(),
			map[string]string{"X-Forwarded-For": "203.0.113.7"})
		if rec.Code != http.StatusCreated {
			t.Fatalf("rate-limit request #%d: status %d, ingin 201, body %s", i+1, rec.Code, rec.Body.String())
		}
	}
	rec = postJSON(t, h, "/api/v1/reservations", validBody(),
		map[string]string{"X-Forwarded-For": "203.0.113.7"})
	if rec.Code != http.StatusTooManyRequests {
		t.Fatalf("request ke-6 IP sama: status %d, ingin 429, body %s", rec.Code, rec.Body.String())
	}
	if got := decodeBody[struct {
		Error string `json:"error"`
	}](t, rec).Error; got != "too many requests, try again later" {
		t.Errorf("pesan 429 = %q, ingin teks baku", got)
	}
	rec = postJSON(t, h, "/api/v1/reservations", validBody(),
		map[string]string{"X-Forwarded-For": "203.0.113.8"})
	if rec.Code != http.StatusCreated {
		t.Errorf("request IP berbeda: status %d, ingin 201, body %s", rec.Code, rec.Body.String())
	}
}

// TestCritiqueEndpoints menguji alur kritik & saran di atas MariaDB:
// POST publik 201 + row tersimpan di critiques dan critique_menus (multi-menu),
// validasi 400, admin 401 tanpa token, serta admin list dan menu-stats.
func TestCritiqueEndpoints(t *testing.T) {
	h, conn := newMariaDBTestServer(t)

	payload := map[string]any{
		"name": "Ani", "visited_date": "2026-11-20", "visited_time": "18:30",
		"menu_names": []string{"Latte", "Croissant"}, "content": "terlalu manis",
	}

	// POST valid (2 menu) → 201 + message; row masuk ke database dan pivot.
	rec := postJSON(t, h, "/api/v1/critiques", payload, map[string]string{
		"X-Forwarded-For": "203.0.113.40",
	})
	if rec.Code != http.StatusCreated {
		t.Fatalf("POST critiques = %d, ingin 201, body %s", rec.Code, rec.Body.String())
	}
	msg := decodeBody[struct {
		Message string `json:"message"`
	}](t, rec)
	if msg.Message == "" {
		t.Error("message kosong")
	}

	var count int
	if err := conn.QueryRowContext(context.Background(),
		`SELECT COUNT(*) FROM critiques`).Scan(&count); err != nil {
		t.Fatalf("hitung critiques: %v", err)
	}
	if count != 1 {
		t.Errorf("row critiques = %d, ingin 1", count)
	}

	var menuPivotCount int
	if err := conn.QueryRowContext(context.Background(),
		`SELECT COUNT(*) FROM critique_menus`).Scan(&menuPivotCount); err != nil {
		t.Fatalf("hitung critique_menus: %v", err)
	}
	if menuPivotCount != 2 {
		t.Errorf("row critique_menus = %d, ingin 2", menuPivotCount)
	}

	// Tanpa name → 400.
	missing := map[string]any{
		"visited_date": "2026-11-20", "visited_time": "18:30",
		"menu_names": []string{"Latte"}, "content": "x",
	}
	rec = postJSON(t, h, "/api/v1/critiques", missing, nil)
	if rec.Code != http.StatusBadRequest {
		t.Errorf("POST tanpa name = %d, ingin 400", rec.Code)
	}

	// Tanggal invalid → 400.
	badDate := map[string]any{
		"name": "Ani", "visited_date": "31-12-2026", "visited_time": "18:30",
		"menu_names": []string{"Latte"}, "content": "x",
	}
	rec = postJSON(t, h, "/api/v1/critiques", badDate, nil)
	if rec.Code != http.StatusBadRequest {
		t.Errorf("POST tanggal invalid = %d, ingin 400", rec.Code)
	}

	// Tanpa menu_names → 400 (menu names are required).
	noMenu := map[string]any{
		"name": "Ani", "visited_date": "2026-11-20", "visited_time": "18:30",
		"content": "x",
	}
	rec = postJSON(t, h, "/api/v1/critiques", noMenu, nil)
	if rec.Code != http.StatusBadRequest {
		t.Errorf("POST tanpa menu_names = %d, ingin 400", rec.Code)
	}
	if got := decodeBody[struct {
		Error string `json:"error"`
	}](t, rec).Error; got != "menu names are required" {
		t.Errorf("pesan error tanpa menu_names = %q, ingin 'menu names are required'", got)
	}

	// menu_names kosong → 400.
	emptyMenu := map[string]any{
		"name": "Ani", "visited_date": "2026-11-20", "visited_time": "18:30",
		"menu_names": []string{" ", ""}, "content": "x",
	}
	rec = postJSON(t, h, "/api/v1/critiques", emptyMenu, nil)
	if rec.Code != http.StatusBadRequest {
		t.Errorf("POST menu_names kosong = %d, ingin 400", rec.Code)
	}

	// Admin tanpa token → 401.
	rec = doRequest(t, h, http.MethodGet, "/api/v1/admin/critiques", "", nil)
	if rec.Code != http.StatusUnauthorized {
		t.Errorf("GET admin critiques tanpa token = %d, ingin 401", rec.Code)
	}
	rec = doRequest(t, h, http.MethodGet, "/api/v1/admin/critiques/menu-stats", "", nil)
	if rec.Code != http.StatusUnauthorized {
		t.Errorf("GET menu-stats tanpa token = %d, ingin 401", rec.Code)
	}

	// Admin dengan token → daftar 1 kritik (2 menu) + stats 2 menu (masing-masing count 1).
	token, _, err := middleware.GenerateToken("test-secret", "admin", time.Hour)
	if err != nil {
		t.Fatalf("generate token admin: %v", err)
	}
	rec = doRequest(t, h, http.MethodGet, "/api/v1/admin/critiques", token, nil)
	if rec.Code != http.StatusOK {
		t.Fatalf("GET admin critiques = %d, ingin 200", rec.Code)
	}
	var items []struct {
		ID        int64    `json:"id"`
		Name      string   `json:"name"`
		MenuNames []string `json:"menu_names"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &items); err != nil {
		t.Fatalf("decode list critiques: %v", err)
	}
	if len(items) != 1 || items[0].Name != "Ani" || len(items[0].MenuNames) != 2 {
		t.Fatalf("list critiques = %+v, ingin 1 baris Ani dengan 2 menu", items)
	}
	if items[0].MenuNames[0] != "Croissant" || items[0].MenuNames[1] != "Latte" {
		t.Errorf("menu_names = %+v, ingin [Croissant Latte]", items[0].MenuNames)
	}

	rec = doRequest(t, h, http.MethodGet, "/api/v1/admin/critiques/menu-stats", token, nil)
	if rec.Code != http.StatusOK {
		t.Fatalf("GET menu-stats = %d, ingin 200", rec.Code)
	}
	var stats []struct {
		MenuName string `json:"menu_name"`
		Count    int64  `json:"count"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &stats); err != nil {
		t.Fatalf("decode menu-stats: %v", err)
	}
	if len(stats) != 2 || stats[0].Count != 1 || stats[1].Count != 1 {
		t.Fatalf("menu-stats = %+v, ingin 2 menu masing-masing count 1", stats)
	}

	// POST kedua untuk Latte → cek ranking stats (Latte count 2, Croissant count 1)
	postSecond := map[string]any{
		"name": "Budi", "visited_date": "2026-11-20", "visited_time": "19:00",
		"menu_names": []string{"Latte"}, "content": "dingin",
	}
	rec = postJSON(t, h, "/api/v1/critiques", postSecond, map[string]string{
		"X-Forwarded-For": "203.0.113.41",
	})
	if rec.Code != http.StatusCreated {
		t.Fatalf("POST kritik kedua = %d, ingin 201", rec.Code)
	}

	rec = doRequest(t, h, http.MethodGet, "/api/v1/admin/critiques/menu-stats", token, nil)
	if rec.Code != http.StatusOK {
		t.Fatalf("GET menu-stats setelah kritik ke-2 = %d, ingin 200", rec.Code)
	}
	stats = nil
	if err := json.Unmarshal(rec.Body.Bytes(), &stats); err != nil {
		t.Fatalf("decode menu-stats: %v", err)
	}
	if len(stats) != 2 || stats[0].MenuName != "Latte" || stats[0].Count != 2 || stats[1].MenuName != "Croissant" || stats[1].Count != 1 {
		t.Errorf("menu-stats setelah kritik ke-2 = %+v, ingin Latte(2) lalu Croissant(1)", stats)
	}

	// POST dengan menu duplikat dalam array → harus didedup
	postDedup := map[string]any{
		"name": "Cici", "visited_date": "2026-11-20", "visited_time": "19:15",
		"menu_names": []string{"Americano", "Americano", "  "}, "content": "pahit",
	}
	rec = postJSON(t, h, "/api/v1/critiques", postDedup, map[string]string{
		"X-Forwarded-For": "203.0.113.42",
	})
	if rec.Code != http.StatusCreated {
		t.Fatalf("POST kritik dedup = %d, ingin 201", rec.Code)
	}
	rec = doRequest(t, h, http.MethodGet, "/api/v1/admin/critiques", token, nil)
	if err := json.Unmarshal(rec.Body.Bytes(), &items); err != nil {
		t.Fatalf("decode list critiques: %v", err)
	}
	if len(items) != 3 || items[0].Name != "Cici" || len(items[0].MenuNames) != 1 || items[0].MenuNames[0] != "Americano" {
		t.Errorf("dedup menu_names = %+v, ingin Cici punya 1 menu [Americano]", items[0])
	}
}

func TestAdminListReservations(t *testing.T) {
	h := newTestServer(t)

	dateA := time.Now().AddDate(0, 0, 1).Format("2006-01-02")
	dateB := time.Now().AddDate(0, 0, 2).Format("2006-01-02")

	mk := func(date, jam string) map[string]any {
		return map[string]any{
			"name":          "Tamu RSVP",
			"phone":         "08123456789",
			"party_size":    2,
			"reserved_date": date,
			"reserved_time": jam,
			"area":          "Indoor",
		}
	}
	// Insert sengaja tidak terurut: A 19:00, A 11:00, B 10:00.
	for _, body := range []map[string]any{
		mk(dateA, "19:00"),
		mk(dateA, "11:00"),
		mk(dateB, "10:00"),
	} {
		if rec := postJSON(t, h, "/api/v1/reservations", body, nil); rec.Code != http.StatusCreated {
			t.Fatalf("insert reservasi: status %d, ingin 201, body %s", rec.Code, rec.Body.String())
		}
	}

	// Tanpa Authorization → 401.
	if rec := doRequest(t, h, http.MethodGet, "/api/v1/admin/reservations", "", nil); rec.Code != http.StatusUnauthorized {
		t.Errorf("tanpa token: status %d, ingin 401", rec.Code)
	}
	// Token salah → 401.
	if rec := doRequest(t, h, http.MethodGet, "/api/v1/admin/reservations", "token-salah", nil); rec.Code != http.StatusUnauthorized {
		t.Errorf("token salah: status %d, ingin 401", rec.Code)
	}

	token, rec := login(t, h, "admin", "admin123")
	if token == "" {
		t.Fatalf("login gagal: status %d, body %s", rec.Code, rec.Body.String())
	}

	type listResp struct {
		Items []model.Reservation `json:"items"`
	}

	// Semua item, urut menaik tanggal lalu jam.
	rec = doRequest(t, h, http.MethodGet, "/api/v1/admin/reservations", token, nil)
	if rec.Code != http.StatusOK {
		t.Fatalf("list semua: status %d, body %s", rec.Code, rec.Body.String())
	}
	items := decodeBody[listResp](t, rec).Items
	want := []struct{ date, jam string }{
		{dateA, "11:00"},
		{dateA, "19:00"},
		{dateB, "10:00"},
	}
	if len(items) != len(want) {
		t.Fatalf("jumlah item = %d, ingin %d", len(items), len(want))
	}
	for i, w := range want {
		if items[i].ReservedDate != w.date || items[i].ReservedTime != w.jam {
			t.Errorf("item[%d] = %s %s, ingin %s %s",
				i, items[i].ReservedDate, items[i].ReservedTime, w.date, w.jam)
		}
		if items[i].CreatedAt.IsZero() {
			t.Errorf("item[%d] created_at harus terisi", i)
		}
	}

	// Filter ?date=<tanggal A> → hanya 2 item tanggal A.
	rec = doRequest(t, h, http.MethodGet, "/api/v1/admin/reservations?date="+dateA, token, nil)
	if rec.Code != http.StatusOK {
		t.Fatalf("list date A: status %d, body %s", rec.Code, rec.Body.String())
	}
	filtered := decodeBody[listResp](t, rec).Items
	if len(filtered) != 2 {
		t.Fatalf("item tanggal A = %d, ingin 2", len(filtered))
	}
	for _, it := range filtered {
		if it.ReservedDate != dateA {
			t.Errorf("item %s %s bocor dari filter tanggal A", it.ReservedDate, it.ReservedTime)
		}
	}

	// Format tanggal salah → 400 dengan pesan baku.
	rec = doRequest(t, h, http.MethodGet, "/api/v1/admin/reservations?date=31-12-2026", token, nil)
	if rec.Code != http.StatusBadRequest {
		t.Errorf("date format salah: status %d, ingin 400, body %s", rec.Code, rec.Body.String())
	}
	got := decodeBody[struct {
		Error string `json:"error"`
	}](t, rec).Error
	if got != "format tanggal tidak valid" {
		t.Errorf("pesan 400 = %q, ingin %q", got, "format tanggal tidak valid")
	}
}
