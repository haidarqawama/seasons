package handler

import (
	"context"
	"encoding/json"
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"seasonscoffee/backend/internal/config"
	"seasonscoffee/backend/internal/db"
	"seasonscoffee/backend/internal/repository"
	"seasonscoffee/backend/migrations"
	"seasonscoffee/backend/seed"
)

// fullAreaStatus membangun payload 4 area lengkap dengan status tertentu.
func fullAreaStatus(state string) map[string]AreaStatus {
	out := map[string]AreaStatus{}
	for _, name := range AreaNames {
		out[name] = AreaStatus{State: state}
	}
	return out
}

// mustJSON mengubah nilai apa pun menjadi string JSON untuk payload tes.
func mustJSON(t *testing.T, v any) string {
	t.Helper()
	b, err := json.Marshal(v)
	if err != nil {
		t.Fatalf("marshal: %v", err)
	}
	return string(b)
}

func TestParseAreaStatusDefaultWhenEmpty(t *testing.T) {
	for _, raw := range []string{"", "   ", "bukan-json", "{}", `{"Indoor":{}}`} {
		got := parseAreaStatus(raw)
		if len(got) != len(AreaNames) {
			t.Fatalf("raw %q: dapat %d area, ingin %d", raw, len(got), len(AreaNames))
		}
		for _, name := range AreaNames {
			if got[name].State != AreaStateAvailable {
				t.Errorf("raw %q: area %q state %q, ingin available", raw, name, got[name].State)
			}
		}
	}
}

func TestParseAreaStatusKeepsValidAndDropsJunk(t *testing.T) {
	raw := `{"Indoor":{"state":"low","note":"sisa 2 kursi 1 meja"},` +
		`"Outdoor":{"state":"full","note":"abaikan"},` +
		`"Area Asing":{"state":"full"},` +
		`"Co-working Space":{"state":"misterius"}}`
	got := parseAreaStatus(raw)

	if got["Indoor"].State != AreaStateLow || got["Indoor"].Note != "sisa 2 kursi 1 meja" {
		t.Errorf("Indoor = %+v, ingin low dengan note", got["Indoor"])
	}
	if got["Outdoor"].State != AreaStateFull || got["Outdoor"].Note != "" {
		t.Errorf("Outdoor = %+v, ingin full tanpa note", got["Outdoor"])
	}
	if got["Indoor Smoking"].State != AreaStateAvailable {
		t.Errorf("Indoor Smoking = %+v, ingin available", got["Indoor Smoking"])
	}
	if got["Co-working Space"].State != AreaStateAvailable {
		t.Errorf("Co-working Space = %+v, state tak dikenal jatuh ke available", got["Co-working Space"])
	}
	if _, ok := got["Area Asing"]; ok {
		t.Error("area tak dikenal tidak boleh ikut terbaca")
	}
}

func TestValidateAreaStatus(t *testing.T) {
	note := "sisa 1 meja 2 kursi (tersedia 2 area)"
	tooLong := strings.Repeat("x", areaNoteMaxRunes+1)
	justRight := strings.Repeat("x", areaNoteMaxRunes)

	cases := []struct {
		name    string
		in      map[string]AreaStatus
		wantErr bool
	}{
		{"semua tersedia", fullAreaStatus(AreaStateAvailable), false},
		{"semua penuh", fullAreaStatus(AreaStateFull), false},
		{"low dengan note bebas", map[string]AreaStatus{
			"Indoor":           {State: AreaStateLow, Note: note},
			"Outdoor":          {State: AreaStateAvailable},
			"Indoor Smoking":   {State: AreaStateAvailable},
			"Co-working Space": {State: AreaStateAvailable},
		}, false},
		{"note tepat 80 karakter", map[string]AreaStatus{
			"Indoor":           {State: AreaStateLow, Note: justRight},
			"Outdoor":          {State: AreaStateAvailable},
			"Indoor Smoking":   {State: AreaStateAvailable},
			"Co-working Space": {State: AreaStateAvailable},
		}, false},
		{"low tanpa note", map[string]AreaStatus{
			"Indoor":           {State: AreaStateLow},
			"Outdoor":          {State: AreaStateAvailable},
			"Indoor Smoking":   {State: AreaStateAvailable},
			"Co-working Space": {State: AreaStateAvailable},
		}, true},
		{"note kepanjangan", map[string]AreaStatus{
			"Indoor":           {State: AreaStateLow, Note: tooLong},
			"Outdoor":          {State: AreaStateAvailable},
			"Indoor Smoking":   {State: AreaStateAvailable},
			"Co-working Space": {State: AreaStateAvailable},
		}, true},
		{"area tak dikenal", map[string]AreaStatus{
			"Indoor":           {State: AreaStateAvailable},
			"Outdoor":          {State: AreaStateAvailable},
			"Indoor Smoking":   {State: AreaStateAvailable},
			"Co-working Space": {State: AreaStateAvailable},
			"Rooftop":          {State: AreaStateAvailable},
		}, true},
		{"area kurang dari 4", map[string]AreaStatus{
			"Indoor": {State: AreaStateAvailable},
		}, true},
		{"state tak sah", map[string]AreaStatus{
			"Indoor":           {State: "penuh-sebagian"},
			"Outdoor":          {State: AreaStateAvailable},
			"Indoor Smoking":   {State: AreaStateAvailable},
			"Co-working Space": {State: AreaStateAvailable},
		}, true},
	}

	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			_, err := validateAreaStatus(tc.in)
			if tc.wantErr && err == nil {
				t.Fatal("ingin error, dapat nil")
			}
			if !tc.wantErr && err != nil {
				t.Fatalf("ingin sukses, dapat error: %v", err)
			}
		})
	}
}

func TestParseAreaPayloadRoundTrip(t *testing.T) {
	in := fullAreaStatus(AreaStateAvailable)
	in["Outdoor"] = AreaStatus{State: AreaStateLow, Note: "sisa 2 meja 4 kursi"}

	encoded, err := parseAreaPayload(mustJSON(t, in))
	if err != nil {
		t.Fatalf("parseAreaPayload: %v", err)
	}
	got := parseAreaStatus(encoded)
	if got["Outdoor"].State != AreaStateLow || got["Outdoor"].Note != "sisa 2 meja 4 kursi" {
		t.Errorf("round-trip Outdoor = %+v", got["Outdoor"])
	}
	if got["Indoor"].State != AreaStateAvailable {
		t.Errorf("round-trip Indoor = %+v, ingin available", got["Indoor"])
	}
}

func TestParseAreaPayloadRejectsBadInput(t *testing.T) {
	for _, raw := range []string{
		`{`,
		`{"Indoor":{"state":"low"}}`,
		`{"Rooftop":{"state":"full"},"Indoor":{"state":"full"},"Outdoor":{"state":"full"},"Indoor Smoking":{"state":"full"},"Co-working Space":{"state":"full"}}`,
	} {
		if _, err := parseAreaPayload(raw); err == nil {
			t.Errorf("payload %s: ingin error, dapat nil", raw)
		}
	}
}

// newSiteHandler membangun handler dengan repository SQLite sungguhan untuk
// menguji alur AdminUpdateSite → AdminGetSite → PublicSite.
func newSiteHandler(t *testing.T) *Handler {
	t.Helper()
	conn, err := db.Open(t.TempDir() + "/site.db")
	if err != nil {
		t.Fatalf("buka db: %v", err)
	}
	t.Cleanup(func() { _ = conn.Close() })
	ctx := context.Background()
	if err := db.Migrate(ctx, conn, migrations.FS); err != nil {
		t.Fatalf("migrasi: %v", err)
	}
	if _, err := seed.Run(ctx, conn, "admin", "admin123"); err != nil {
		t.Fatalf("seed: %v", err)
	}
	return New(Deps{
		Config: &config.Config{JWTSecret: "test-secret", JWTTTL: time.Hour},
		Logger: slog.New(slog.NewTextHandler(io.Discard, nil)),
		Site:   repository.NewSiteRepository(conn),
	})
}

func TestAdminUpdateSiteValidatesAreaStatus(t *testing.T) {
	h := newSiteHandler(t)

	put := func(body string) *httptest.ResponseRecorder {
		req := httptest.NewRequest(http.MethodPut, "/api/v1/admin/site", strings.NewReader(body))
		req.Header.Set("Content-Type", "application/json")
		rec := httptest.NewRecorder()
		h.AdminUpdateSite(rec, req)
		return rec
	}

	// Key area_status kosong belum pernah ada: GET publik wajib sudah berisi
	// default 4 area tersedia supaya landing tidak menangani key hilang.
	req := httptest.NewRequest(http.MethodGet, "/api/v1/site", nil)
	rec := httptest.NewRecorder()
	h.PublicSite(rec, req)
	var before map[string]any
	if err := json.Unmarshal(rec.Body.Bytes(), &before); err != nil {
		t.Fatalf("decode GET: %v", err)
	}
	raw, _ := before[areaStatusKey].(string)
	if len(parseAreaStatus(raw)) != len(AreaNames) {
		t.Fatalf("GET publik tanpa default area: %q", raw)
	}

	// Payload sah: low ber-note disimpan utuh.
	valid := map[string]AreaStatus{
		"Indoor":           {State: AreaStateFull},
		"Outdoor":          {State: AreaStateLow, Note: "sisa 2 kursi 1 meja"},
		"Indoor Smoking":   {State: AreaStateAvailable},
		"Co-working Space": {State: AreaStateAvailable},
	}
	rec = put(`{"area_status":` + mustJSON(t, mustJSON(t, valid)) + `}`)
	if rec.Code != http.StatusOK {
		t.Fatalf("payload sah: status %d, body %s", rec.Code, rec.Body.String())
	}

	// low tanpa note ditolak 400 dan tidak mengubah data tersimpan.
	rec = put(`{"area_status":` + mustJSON(t, mustJSON(t, fullAreaStatus(AreaStateLow))) + `}`)
	if rec.Code != http.StatusBadRequest {
		t.Errorf("low tanpa note: status %d, ingin 400, body %s", rec.Code, rec.Body.String())
	}

	req = httptest.NewRequest(http.MethodGet, "/api/v1/admin/site", nil)
	rec = httptest.NewRecorder()
	h.AdminGetSite(rec, req)
	var after map[string]any
	if err := json.Unmarshal(rec.Body.Bytes(), &after); err != nil {
		t.Fatalf("decode admin GET: %v", err)
	}
	stored := parseAreaStatus(after[areaStatusKey].(string))
	if stored["Outdoor"].State != AreaStateLow || stored["Outdoor"].Note != "sisa 2 kursi 1 meja" {
		t.Errorf("Outdoor tersimpan = %+v", stored["Outdoor"])
	}
	if stored["Indoor"].State != AreaStateFull {
		t.Errorf("Indoor tersimpan = %+v, ingin full", stored["Indoor"])
	}

	// Setting lain tetap berfungsi seperti sebelumnya.
	rec = put(`{"tagline":"Kopi untuk semua musim"}`)
	if rec.Code != http.StatusOK {
		t.Fatalf("tagline: status %d, body %s", rec.Code, rec.Body.String())
	}
}
