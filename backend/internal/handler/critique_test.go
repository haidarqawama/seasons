package handler_test

import (
	"encoding/json"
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
		name      string
		body      string
		wantError string
	}{
		{"tanpa name", `{"visited_date":"2026-11-20","visited_time":"18:30","menu_names":["Latte"],"content":"x"}`, "name is required"},
		{"name kosong", `{"name":"  ","visited_date":"2026-11-20","visited_time":"18:30","menu_names":["Latte"],"content":"x"}`, "name is required"},
		{"tanggal invalid", `{"name":"Ani","visited_date":"31-12-2026","visited_time":"18:30","menu_names":["Latte"],"content":"x"}`, "invalid date"},
		{"jam invalid", `{"name":"Ani","visited_date":"2026-11-20","visited_time":"25:99","menu_names":["Latte"],"content":"x"}`, "invalid time"},
		{"tanpa menu_names", `{"name":"Ani","visited_date":"2026-11-20","visited_time":"18:30","content":"x"}`, "menu names are required"},
		{"menu_names slice kosong", `{"name":"Ani","visited_date":"2026-11-20","visited_time":"18:30","menu_names":[],"content":"x"}`, "menu names are required"},
		{"menu_names hanya spasi", `{"name":"Ani","visited_date":"2026-11-20","visited_time":"18:30","menu_names":[" ",""],"content":"x"}`, "menu names are required"},
		{"legacy menu_name string diabaikan", `{"name":"Ani","visited_date":"2026-11-20","visited_time":"18:30","menu_name":"Latte","content":"x"}`, "menu names are required"},
		{"content kosong", `{"name":"Ani","visited_date":"2026-11-20","visited_time":"18:30","menu_names":["Latte"],"content":" "}`, "content is required"},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			rec := postCritique(t, h, tc.body)
			wantCritiqueStatus(t, rec, http.StatusBadRequest, tc.name)
			var resp struct {
				Error string `json:"error"`
			}
			if err := json.Unmarshal(rec.Body.Bytes(), &resp); err != nil {
				t.Fatalf("%s: unmarshal response: %v", tc.name, err)
			}
			if resp.Error != tc.wantError {
				t.Errorf("%s: error %q, ingin %q", tc.name, resp.Error, tc.wantError)
			}
		})
	}

	// Body JSON rusak juga 400, bukan panic.
	wantCritiqueStatus(t, postCritique(t, h, `{tidak-valid`), http.StatusBadRequest, "body rusak")
}
