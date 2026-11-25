package handler_test

import (
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"seasonscoffee/backend/internal/config"
	"seasonscoffee/backend/internal/handler"
)

// newCritiqueHandler membangun handler tanpa repository: tes di sini hanya
// kasus validasi yang selalu berhenti sebelum menyentuh database.
func newCritiqueHandler() *handler.Handler {
	return handler.New(handler.Deps{
		Config: &config.Config{JWTSecret: "test-secret", JWTTTL: time.Hour},
		Logger: slog.New(slog.NewTextHandler(io.Discard, nil)),
	})
}

func postCritique(t *testing.T, h *handler.Handler, body string) *httptest.ResponseRecorder {
	t.Helper()
	req := httptest.NewRequest(http.MethodPost, "/api/v1/critiques", strings.NewReader(body))
	req.Header.Set("Content-Type", "application/json")
	rec := httptest.NewRecorder()
	h.CreateCritique(rec, req)
	return rec
}

func wantCritiqueStatus(t *testing.T, rec *httptest.ResponseRecorder, want int, label string) {
	t.Helper()
	if rec.Code != want {
		t.Errorf("%s: status %d, ingin %d, body %s", label, rec.Code, want, rec.Body.String())
	}
}

// TestCreateCritiqueValidation memastikan body wajib dan format tanggal/jam
// divalidasi sebelum request menyentuh database.
func TestCreateCritiqueValidation(t *testing.T) {
	h := newCritiqueHandler()

	cases := []struct {
		name string
		body string
	}{
		{"tanpa name", `{"visited_date":"2026-11-20","visited_time":"18:30","menu_name":"Latte","content":"x"}`},
		{"name kosong", `{"name":"  ","visited_date":"2026-11-20","visited_time":"18:30","menu_name":"Latte","content":"x"}`},
		{"tanggal invalid", `{"name":"Ani","visited_date":"31-12-2026","visited_time":"18:30","menu_name":"Latte","content":"x"}`},
		{"jam invalid", `{"name":"Ani","visited_date":"2026-11-20","visited_time":"25:99","menu_name":"Latte","content":"x"}`},
		{"menu kosong", `{"name":"Ani","visited_date":"2026-11-20","visited_time":"18:30","menu_name":" ","content":"x"}`},
		{"content kosong", `{"name":"Ani","visited_date":"2026-11-20","visited_time":"18:30","menu_name":"Latte","content":" "}`},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			wantCritiqueStatus(t, postCritique(t, h, tc.body), http.StatusBadRequest, tc.name)
		})
	}

	// Body JSON rusak juga 400, bukan panic.
	wantCritiqueStatus(t, postCritique(t, h, `{tidak-valid`), http.StatusBadRequest, "body rusak")
}
