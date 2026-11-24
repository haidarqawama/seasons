package router_test

import (
	"context"
	"net/http"
	"testing"

	"seasonscoffee/backend/seed"
)

// TestAdminRegisterDeviceOnMariaDB memastikan POST /api/v1/admin/devices
// butuh admin, menjawab 204, dan barisnya masuk ke device_tokens.
// Upsert token yang sama tidak menghasilkan baris ganda.
func TestAdminRegisterDeviceOnMariaDB(t *testing.T) {
	h, conn := newMariaDBTestServer(t)
	ctx := context.Background()

	// Server tes tidak auto-seed; isi admin agar login bisa dilakukan.
	if _, err := seed.Run(ctx, conn, "admin", "admin123"); err != nil {
		t.Fatalf("seed admin: %v", err)
	}

	// Tanpa token → 401.
	rec := doRequest(t, h, http.MethodPost, "/api/v1/admin/devices", "",
		map[string]string{"token": "dev-1", "platform": "android"})
	if rec.Code != http.StatusUnauthorized {
		t.Errorf("tanpa token: status = %d, ingin 401", rec.Code)
	}

	token, rec := login(t, h, "admin", "admin123")
	if token == "" {
		t.Fatalf("login gagal: status = %d, body = %s", rec.Code, rec.Body.String())
	}

	// Token kosong → 400.
	rec = doRequest(t, h, http.MethodPost, "/api/v1/admin/devices", token,
		map[string]string{"token": "  ", "platform": "android"})
	if rec.Code != http.StatusBadRequest {
		t.Errorf("token kosong: status = %d, ingin 400", rec.Code)
	}

	// Registrasi valid → 204 + baris masuk DB.
	rec = doRequest(t, h, http.MethodPost, "/api/v1/admin/devices", token,
		map[string]string{"token": "device-token-xyz", "platform": "ios"})
	if rec.Code != http.StatusNoContent {
		t.Fatalf("registrasi valid: status = %d, ingin 204, body = %s", rec.Code, rec.Body.String())
	}

	var count int
	if err := conn.QueryRowContext(ctx,
		`SELECT COUNT(1) FROM device_tokens WHERE token = ? AND platform = ?`,
		"device-token-xyz", "ios").Scan(&count); err != nil {
		t.Fatalf("query device_tokens: %v", err)
	}
	if count != 1 {
		t.Errorf("baris device_tokens = %d, ingin 1", count)
	}

	// Token sama, platform beda → update, tetap satu baris.
	rec = doRequest(t, h, http.MethodPost, "/api/v1/admin/devices", token,
		map[string]string{"token": "device-token-xyz", "platform": "android"})
	if rec.Code != http.StatusNoContent {
		t.Fatalf("upsert ulang: status = %d, ingin 204", rec.Code)
	}
	if err := conn.QueryRowContext(ctx,
		`SELECT COUNT(1) FROM device_tokens WHERE token = ? AND platform = ?`,
		"device-token-xyz", "android").Scan(&count); err != nil {
		t.Fatalf("query ulang: %v", err)
	}
	if count != 1 {
		t.Errorf("baris setelah upsert ulang = %d, ingin 1", count)
	}
}
