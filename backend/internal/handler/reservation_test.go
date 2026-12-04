package handler

import (
	"context"
	"encoding/json"
	"errors"
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"seasonscoffee/backend/internal/config"
	"seasonscoffee/backend/internal/db"
	"seasonscoffee/backend/internal/model"
	"seasonscoffee/backend/internal/repository"
	"seasonscoffee/backend/migrations"
)

func newReservationHandler(t *testing.T) (*Handler, *repository.ReservationRepository) {
	t.Helper()
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	conn, err := db.Open(t.TempDir() + "/rsvp.db")
	if err != nil {
		t.Fatalf("buka db: %v", err)
	}
	t.Cleanup(func() { _ = conn.Close() })

	if err := db.Migrate(ctx, conn, migrations.FS); err != nil {
		t.Fatalf("migrasi: %v", err)
	}
	repo := repository.NewReservationRepository(conn)
	h := New(Deps{
		Config:       &config.Config{AdminUsername: "admin"},
		Logger:       slog.New(slog.NewTextHandler(io.Discard, nil)),
		Reservations: repo,
	})
	return h, repo
}

func TestAdminUpdateReservationStatus(t *testing.T) {
	h, repo := newReservationHandler(t)
	res := model.Reservation{
		Name:         "Budi",
		Phone:        "08123456789",
		PartySize:    4,
		ReservedDate: "2026-12-01",
		ReservedTime: "19:00",
		Area:         "Indoor",
		Status:       "new",
	}
	if err := repo.Create(context.Background(), &res); err != nil {
		t.Fatalf("seed reservasi: %v", err)
	}

	mux := http.NewServeMux()
	mux.HandleFunc("PATCH /api/v1/admin/reservations/{id}", h.AdminUpdateReservationStatus)

	t.Run("berhasil ubah ke confirmed", func(t *testing.T) {
		req := httptest.NewRequest(http.MethodPatch, "/api/v1/admin/reservations/1", strings.NewReader(`{"status":"confirmed"}`))
		rec := httptest.NewRecorder()
		mux.ServeHTTP(rec, req)
		if rec.Code != http.StatusOK {
			t.Fatalf("status = %d, body = %s", rec.Code, rec.Body.String())
		}
		items, err := repo.List(context.Background(), "")
		if err != nil || len(items) != 1 || items[0].Status != "confirmed" {
			t.Fatalf("status DB tidak berubah: %+v, err=%v", items, err)
		}
	})

	t.Run("status tidak sah ditolak 400", func(t *testing.T) {
		req := httptest.NewRequest(http.MethodPatch, "/api/v1/admin/reservations/1", strings.NewReader(`{"status":"invalid"}`))
		rec := httptest.NewRecorder()
		mux.ServeHTTP(rec, req)
		if rec.Code != http.StatusBadRequest {
			t.Fatalf("status = %d, want 400", rec.Code)
		}
	})

	t.Run("id tidak ditemukan 404", func(t *testing.T) {
		req := httptest.NewRequest(http.MethodPatch, "/api/v1/admin/reservations/9999", strings.NewReader(`{"status":"confirmed"}`))
		rec := httptest.NewRecorder()
		mux.ServeHTTP(rec, req)
		if rec.Code != http.StatusNotFound {
			t.Fatalf("status = %d, want 404", rec.Code)
		}
	})

	t.Run("id bukan angka 400", func(t *testing.T) {
		req := httptest.NewRequest(http.MethodPatch, "/api/v1/admin/reservations/abc", strings.NewReader(`{"status":"confirmed"}`))
		rec := httptest.NewRecorder()
		mux.ServeHTTP(rec, req)
		if rec.Code != http.StatusBadRequest {
			t.Fatalf("status = %d, want 400", rec.Code)
		}
	})
}

func TestAdminUpdateReservationStatus_WhatsApp(t *testing.T) {
	ctx := context.Background()
	conn, err := db.Open(t.TempDir() + "/rsvp_wa.db")
	if err != nil {
		t.Fatalf("buka db: %v", err)
	}
	t.Cleanup(func() { _ = conn.Close() })
	if err := db.Migrate(ctx, conn, migrations.FS); err != nil {
		t.Fatalf("migrasi: %v", err)
	}
	repo := repository.NewReservationRepository(conn)
	res := model.Reservation{
		Name:         "Sinta",
		Phone:        "081234567890",
		PartySize:    2,
		ReservedDate: "2026-12-10",
		ReservedTime: "19:30",
		Area:         "Outdoor",
		Status:       "new",
	}
	if err := repo.Create(ctx, &res); err != nil {
		t.Fatalf("seed reservasi: %v", err)
	}

	t.Run("confirmed kirim WA sukses", func(t *testing.T) {
		mock := &mockWASender{}
		h := New(Deps{
			Config:       &config.Config{AdminUsername: "admin"},
			Logger:       slog.New(slog.NewTextHandler(io.Discard, nil)),
			Reservations: repo,
			WA:           mock,
		})
		mux := http.NewServeMux()
		mux.HandleFunc("PATCH /api/v1/admin/reservations/{id}", h.AdminUpdateReservationStatus)

		req := httptest.NewRequest(http.MethodPatch, "/api/v1/admin/reservations/1", strings.NewReader(`{"status":"confirmed"}`))
		rec := httptest.NewRecorder()
		mux.ServeHTTP(rec, req)
		if rec.Code != http.StatusOK {
			t.Fatalf("status = %d, body = %s", rec.Code, rec.Body.String())
		}
		var out struct {
			ID      int64  `json:"id"`
			Status  string `json:"status"`
			WASent  bool   `json:"wa_sent"`
			WAError string `json:"wa_error"`
		}
		if err := json.Unmarshal(rec.Body.Bytes(), &out); err != nil {
			t.Fatalf("decode: %v", err)
		}
		if !out.WASent || out.WAError != "" {
			t.Fatalf("expected wa_sent=true, got %+v", out)
		}
		if mock.sentTarget != "081234567890" || !strings.Contains(mock.sentText, "Sinta") || !strings.Contains(mock.sentText, "Outdoor") {
			t.Fatalf("unexpected WA message: target=%q text=%q", mock.sentTarget, mock.sentText)
		}
	})

	t.Run("cancelled saat WA error tetap 200", func(t *testing.T) {
		mock := &mockWASender{sendErr: errors.New("wa tidak terhubung")}
		h := New(Deps{
			Config:       &config.Config{AdminUsername: "admin"},
			Logger:       slog.New(slog.NewTextHandler(io.Discard, nil)),
			Reservations: repo,
			WA:           mock,
		})
		mux := http.NewServeMux()
		mux.HandleFunc("PATCH /api/v1/admin/reservations/{id}", h.AdminUpdateReservationStatus)

		req := httptest.NewRequest(http.MethodPatch, "/api/v1/admin/reservations/1", strings.NewReader(`{"status":"cancelled"}`))
		rec := httptest.NewRecorder()
		mux.ServeHTTP(rec, req)
		if rec.Code != http.StatusOK {
			t.Fatalf("status = %d, body = %s", rec.Code, rec.Body.String())
		}
		var out struct {
			Status  string `json:"status"`
			WASent  bool   `json:"wa_sent"`
			WAError string `json:"wa_error"`
		}
		_ = json.Unmarshal(rec.Body.Bytes(), &out)
		if out.Status != "cancelled" || out.WASent || out.WAError == "" {
			t.Fatalf("unexpected output: %+v", out)
		}
		got, err := repo.List(ctx, "")
		if err != nil || len(got) != 1 || got[0].Status != "cancelled" {
			t.Fatalf("DB status tidak berubah ke cancelled: %+v", got)
		}
	})
}
