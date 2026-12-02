package handler

import (
	"context"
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
