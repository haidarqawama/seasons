# WhatsApp (`whatsmeow`), Tab Chat Kasir, dan Alur Status Reservasi Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Mengintegrasikan WhatsApp (`whatsmeow`) ke backend Go, menambahkan overlay konfirmasi WA setelah submit `/rsvp`, menambahkan tab ke-4 `Chat` (QR + inbox teks) di APK kasir, serta menambahkan tombol `Selesai`/`Cancel` + auto-kirim WA + badge `Potensi bentrok` di `ReservationsScreen`.

**Architecture:** `whatsmeow` berjalan di dalam proses `seasons-api` memakai `modernc.org/sqlite` pada volume persisten `/wa`, sementara riwayat chat teks 1-on-1 disimpan di MariaDB (`wa_messages`). APK kasir mengakses endpoint `/api/v1/admin/wa/*` lewat polling ringan di tab `Chat`, dan `/rsvp` membuka overlay blur dengan tombol `wa.me` setelah reservasi dibuat.

**Tech Stack:** Go 1.26 (`go.mau.fi/whatsmeow`, `modernc.org/sqlite`), MariaDB 10.11, Next.js 16.4.6 / React 19, Flutter ^3.14.0 (`qr_flutter`, `url_launcher`).

**Spec:** `docs/superpowers/specs/2026-12-04-whatsapp-reservation-chat-design.md`

## Global Constraints

- Driver SQLite Go wajib `modernc.org/sqlite` (tanpa CGO).
- `WA_CAFE_PHONE` default `6282330741950` (dari nomor cafe `082330741950`).
- `WA_STORE_PATH` default kosong di lokal/test; di `docker-compose.yml` di-set `/wa/whatsmeow.db` pada volume `seasons-wa-data`.
- Hanya pesan teks 1-on-1 (`@s.whatsapp.net`) yang disimpan dan ditampilkan; abaikan Status, grup, newsletter/channel, calls, dan media.
- Perubahan TIDAK di-commit oleh agen (user yang commit sendiri).

## Review Focus

- Nomor HP tamu berformat `08...`, `+628...`, `0812-3456-7890`, atau `628...` harus dinormalisasi ke `628...@s.whatsapp.net`, dan input invalid menghasilkan error tanpa panic (Task 3).
- Event pesan dari `status@broadcast`, `@g.us`, `@newsletter`, atau pesan non-teks harus diabaikan dan tidak masuk `wa_messages` (Task 3).
- `PATCH /api/v1/admin/reservations/{id}` saat WA belum konek / `wa == nil` tetap mengembalikan `200 OK` dengan `wa_sent: false` (Task 5).
- Setelah submit `/rsvp` sukses, overlay blur muncul di tengah layar dan tombol `Konfirmasi via WhatsApp` tetap memakai `6282330741950` bila `wa_cafe_phone` kosong (Task 6).
- Deteksi `Potensi bentrok` di APK hanya menandai dua reservasi dengan area & tanggal sama, selisih jam < 3 jam, dan keduanya belum `done`/`cancelled` (Task 8).

---

### Task 1: Config, Docker Volume, & Migrasi `wa_messages`

**Files:**
- Modify: `backend/internal/config/config.go`
- Modify: `docker-compose.yml`
- Create: `backend/migrations/mariadb/0006_wa_messages.sql`
- Create: `backend/migrations/0004_wa_messages.sql`
- Test: `backend/internal/config/config_test.go`

**Interfaces:**
- Produces: `Config.WAStorePath string`, `Config.WACafePhone string`, tabel `wa_messages(id, chat_jid, sender_name, direction, body, wa_msg_id, created_at)`.

- [ ] **Step 1: Write the failing test in `backend/internal/config/config_test.go`**

```go
func TestLoadWAConfigDefaults(t *testing.T) {
	t.Setenv("WA_STORE_PATH", "")
	t.Setenv("WA_CAFE_PHONE", "")
	cfg, err := Load()
	if err != nil {
		t.Fatalf("Load: %v", err)
	}
	if cfg.WAStorePath != "" {
		t.Fatalf("WAStorePath = %q, want empty", cfg.WAStorePath)
	}
	if cfg.WACafePhone != "6282330741950" {
		t.Fatalf("WACafePhone = %q, want 6282330741950", cfg.WACafePhone)
	}
}
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd backend && go test ./internal/config -run TestLoadWAConfigDefaults -v`
Expected: FAIL (field `WAStorePath` / `WACafePhone` belum ada).

- [ ] **Step 3: Update `config.go`, `docker-compose.yml`, dan tambah migrasi `wa_messages`**
  - Tambah `WAStorePath` (`WA_STORE_PATH`, default `""`) dan `WACafePhone` (`WA_CAFE_PHONE`, default `"6282330741950"`) ke `config.Config` & `Load()`.
  - Tambah named volume `seasons-wa-data` di `docker-compose.yml`, mount `- seasons-wa-data:/wa` ke `seasons-api`, serta env `WA_STORE_PATH: /wa/whatsmeow.db` dan `WA_CAFE_PHONE: ${WA_CAFE_PHONE:-6282330741950}`.
  - Buat `backend/migrations/mariadb/0006_wa_messages.sql` dan `backend/migrations/0004_wa_messages.sql` (SQLite) untuk tabel `wa_messages` beserta index `(chat_jid, created_at)` dan `(created_at)`.

- [ ] **Step 4: Run test to verify it passes**

Run: `cd backend && go test ./internal/config ./internal/db -count=1`
Expected: PASS.

---

### Task 2: Repository `wa_messages`

**Files:**
- Create: `backend/internal/model/wa_message.go`
- Create: `backend/internal/repository/wa_message.go`
- Test: `backend/internal/repository/wa_message_test.go`

**Interfaces:**
- Produces:
  - `model.WAMessage`, `model.WAChatThread`
  - `NewWAMessageRepository(db *sql.DB) *WAMessageRepository`
  - `(r *WAMessageRepository) Save(ctx context.Context, msg model.WAMessage) (int64, error)`
  - `(r *WAMessageRepository) ListThreads(ctx context.Context, limit int) ([]model.WAChatThread, error)`
  - `(r *WAMessageRepository) ListMessages(ctx context.Context, chatJID string, limit int) ([]model.WAMessage, error)`

- [ ] **Step 1: Write the failing test in `backend/internal/repository/wa_message_test.go`**

Uji `Save` pesan masuk & keluar untuk 2 JID berbeda, `ListThreads` mengembalikan thread urut terbaru dengan pesan terakhir per JID, dan `ListMessages` mengembalikan pesan untuk satu JID secara kronologis.

- [ ] **Step 2: Run test to verify it fails**

Run: `cd backend && go test ./internal/repository -run TestWAMessageRepository -v`
Expected: FAIL (type/repository belum ada).

- [ ] **Step 3: Implement `model/wa_message.go` dan `repository/wa_message.go`**
  - Gunakan SQL standar (`INSERT INTO wa_messages ...`, `GROUP BY` / subquery per `chat_jid`) yang berjalan di MariaDB dan SQLite.

- [ ] **Step 4: Run test to verify it passes**

Run: `cd backend && go test ./internal/repository -run TestWAMessageRepository -v`
Expected: PASS.

---

### Task 3: Service `whatsmeow`, Normalisasi JID, & Filter Event

**Files:**
- Modify: `backend/go.mod` (`go get go.mau.fi/whatsmeow`)
- Create: `backend/internal/wa/service.go`
- Test: `backend/internal/wa/service_test.go`

**Interfaces:**
- Consumes: `repository.WAMessageRepository`
- Produces:
  - `wa.NormalizePhoneToJID(phone string) (string, error)`
  - `wa.ExtractTextMessage(msg *waE2E.Message) (string, bool)`
  - `wa.IsPersonalJID(jid string) bool`
  - `type Sender interface { SendText(ctx context.Context, phoneOrJID, text string) error; Status() Status; Logout(ctx context.Context) error }`
  - `wa.NewService(ctx context.Context, storePath string, repo *repository.WAMessageRepository, log *slog.Logger) (*Service, error)`

- [ ] **Step 1: Write the failing test in `backend/internal/wa/service_test.go`**

```go
func TestNormalizePhoneToJID(t *testing.T) {
	// "082330741950" -> "6282330741950@s.whatsapp.net"
	// "+62 812-3456-7890" -> "6281234567890@s.whatsapp.net"
	// "6281234567890@s.whatsapp.net" -> unchanged
	// "abc" -> error
}

func TestIsPersonalJID(t *testing.T) {
	// "@s.whatsapp.net" -> true
	// "status@broadcast", "123@g.us", "123@newsletter" -> false
}
```
Tambah juga `TestExtractTextMessage` (Conversation, ExtendedTextMessage, nil/image → false).

- [ ] **Step 2: Run test to verify it fails**

Run: `cd backend && go test ./internal/wa -v`
Expected: FAIL.

- [ ] **Step 3: Tambah `go.mau.fi/whatsmeow` dan implement `backend/internal/wa/service.go`**
  - Buka `sqlstore.New(ctx, "sqlite", "file:"+storePath+"?_pragma=foreign_keys(1)", ...)` dengan `modernc.org/sqlite`.
  - Tangani QR channel, `events.Connected`, `events.LoggedOut`, dan `events.Message` (hanya personal + teks → simpan via `repo.Save`).
  - Implementasikan `SendText`, `Status()`, `Logout(ctx)`, `Close()`.

- [ ] **Step 4: Run test to verify it passes**

Run: `cd backend && go test ./internal/wa -count=1`
Expected: PASS.

---

### Task 4: Endpoint Admin WA & `PublicSite` `wa_cafe_phone`

**Files:**
- Modify: `backend/internal/handler/handler.go` (`Deps.WA`, `Deps.WAMessages`)
- Modify: `backend/internal/handler/public.go` (sisipkan `wa_cafe_phone` dari `h.cfg.WACafePhone`)
- Create: `backend/internal/handler/wa.go`
- Modify: `backend/internal/router/router.go`
- Modify: `backend/main.go` (inisialisasi `wa.Service` saat `cfg.WAStorePath != ""`)
- Test: `backend/internal/handler/wa_test.go`

**Interfaces:**
- Produces HTTP routes (JWT admin):
  - `GET /api/v1/admin/wa/status`
  - `POST /api/v1/admin/wa/logout`
  - `GET /api/v1/admin/wa/chats`
  - `GET /api/v1/admin/wa/chats/{jid}/messages`
  - `POST /api/v1/admin/wa/chats/{jid}/send`

- [ ] **Step 1: Write the failing test in `backend/internal/handler/wa_test.go`**

Uji `AdminWAStatus` (saat `wa == nil` dan saat mock `Sender` terhubung), `AdminWAListChats`, `AdminWAListMessages`, `AdminWASendMessage` (validasi body kosong → 400; kirim sukses → tersimpan di `wa_messages`), serta `PublicSite` menyertakan `wa_cafe_phone`.

- [ ] **Step 2: Run test to verify it fails**

Run: `cd backend && go test ./internal/handler -run "TestAdminWA|TestPublicSiteIncludesWACafePhone" -v`
Expected: FAIL.

- [ ] **Step 3: Implement `handler/wa.go`, update `handler.go`, `public.go`, `router.go`, `main.go`**

- [ ] **Step 4: Run test to verify it passes**

Run: `cd backend && go test ./internal/handler ./internal/router -count=1`
Expected: PASS.

---

### Task 5: Auto-kirim WA pada `PATCH /api/v1/admin/reservations/{id}`

**Files:**
- Modify: `backend/internal/repository/reservation.go` (tambah `FindByID(ctx context.Context, id int64) (model.Reservation, bool, error)`)
- Modify: `backend/internal/handler/reservation.go` (`AdminUpdateReservationStatus`)
- Test: `backend/internal/handler/reservation_test.go`

**Interfaces:**
- Consumes: `wa.Sender.SendText`, `repository.ReservationRepository.FindByID`
- Produces: JSON response `PATCH /api/v1/admin/reservations/{id}` → `{"id": id, "status": status, "wa_sent": bool, "wa_error": string}`

- [ ] **Step 1: Write the failing test in `backend/internal/handler/reservation_test.go`**

Tambahkan subtest:
1. Update ke `confirmed` saat mock WA terhubung → `wa_sent: true`, pesan WA terkirim ke nomor tamu.
2. Update ke `cancelled` saat mock WA error / `wa == nil` → HTTP tetap `200`, DB berubah `cancelled`, `wa_sent: false`, `wa_error` terisi.

- [ ] **Step 2: Run test to verify it fails**

Run: `cd backend && go test ./internal/handler -run TestAdminUpdateReservationStatus -v`
Expected: FAIL.

- [ ] **Step 3: Implement `FindByID` di `repository/reservation.go` & integrasi WA di `AdminUpdateReservationStatus`**
  - Saat `status == "confirmed"` atau `"cancelled"`, bentuk pesan Bahasa Indonesia yang jelas (nama, tanggal, jam, area) dan kirim lewat `h.wa.SendText` dengan timeout 5 detik. Catat juga pesan keluar ke `h.waMessages` bila tersedia.

- [ ] **Step 4: Run test to verify it passes**

Run: `cd backend && go test ./... -count=1`
Expected: PASS semua package Go.

---

### Task 6: Landing `/rsvp` — Overlay Konfirmasi WhatsApp Blur

**Files:**
- Create: `frontend/lib/waLink.ts`
- Create: `frontend/lib/waLink.test.mjs`
- Modify: `frontend/app/rsvp/page.tsx`
- Modify: `frontend/app/globals.css`

**Interfaces:**
- Produces: `DEFAULT_WA_CAFE_PHONE = "6282330741950"`, `buildRsvpWhatsAppUrl(phone: string, rsvp: { name, reserved_date, reserved_time, area, party_size }): string`

- [ ] **Step 1: Write the failing test in `frontend/lib/waLink.test.mjs`**

Uji `buildRsvpWhatsAppUrl` dengan nomor kosong (fallback ke `6282330741950`), nomor `082330741950` (dinormalisasi ke `6282330741950`), dan teks URL-encoded berisi nama, tanggal, jam, area, jumlah tamu.

- [ ] **Step 2: Run test to verify it fails**

Run: `cd frontend && node --test lib/waLink.test.mjs`
Expected: FAIL.

- [ ] **Step 3: Implement `frontend/lib/waLink.ts`, update `frontend/app/rsvp/page.tsx` & `globals.css`**
  - Simpan `waCafePhone` dari `GET /api/v1/site` (`data?.wa_cafe_phone`), fallback `DEFAULT_WA_CAFE_PHONE`.
  - Simpan `submittedRsvp` saat submit `201` sukses.
  - Saat `rsvpStatus === "success" && submittedRsvp`, tampilkan overlay di tengah layar dengan background blur (`.rsvp-success-overlay` menggunakan style senada `.rsvp-full-overlay`), tombol utama **Konfirmasi via WhatsApp** (`<a href={...} target="_blank" rel="noopener noreferrer">`), dan tombol sekunder **Buat Reservasi Lagi** (`resetRsvp`).

- [ ] **Step 4: Run verification**

Run: `cd frontend && node --test lib/waLink.test.mjs && npx tsc --noEmit && npm run build`
Expected: PASS semua check & build.

---

### Task 7: APK Kasir — ApiClient WA & Tab ke-4 `Chat`

**Files:**
- Modify: `app-kasir/pubspec.yaml` (`flutter pub add qr_flutter`)
- Modify: `app-kasir/lib/services/api_client.dart`
- Create: `app-kasir/lib/screens/wa_chat_screen.dart`
- Create: `app-kasir/lib/screens/wa_chat_detail_screen.dart`
- Modify: `app-kasir/lib/screens/home_screen.dart`
- Test: `app-kasir/test/wa_chat_screen_test.dart`

**Interfaces:**
- Consumes: `/api/v1/admin/wa/{status,logout,chats,chats/{jid}/messages,chats/{jid}/send}`
- Produces: Tab ke-4 `Chat` (`Icons.chat_outlined` / `Icons.chat`) di `HomeScreen`.

- [ ] **Step 1: Write the failing test in `app-kasir/test/wa_chat_screen_test.dart`**

Uji dua skenario dengan mock `ApiClient`:
1. `connected == false` & `qr != ""` → render widget QR (`QrImageView`) dan teks instruksi scan.
2. `connected == true` → render daftar percakapan, ketuk item membuka layar detail & bisa kirim balasan teks.

- [ ] **Step 2: Run test to verify it fails**

Run: `cd app-kasir && flutter test test/wa_chat_screen_test.dart`
Expected: FAIL.

- [ ] **Step 3: Tambah `qr_flutter`, method WA di `api_client.dart`, buat `wa_chat_screen.dart` + `wa_chat_detail_screen.dart`, tambah ke `home_screen.dart`**

- [ ] **Step 4: Run test to verify it passes**

Run: `cd app-kasir && flutter analyze && flutter test test/wa_chat_screen_test.dart`
Expected: PASS.

---

### Task 8: APK Kasir — Tombol `Selesai` & `Cancel` + Badge `Potensi bentrok`

**Files:**
- Modify: `app-kasir/lib/services/api_client.dart` (`updateReservationStatus` mengembalikan `Map<String, dynamic>` berisi `status`, `wa_sent`, `wa_error`)
- Modify: `app-kasir/lib/screens/reservations_screen.dart`
- Test: `app-kasir/test/reservations_screen_test.dart`

**Interfaces:**
- Produces: Helper `bool hasReservationConflict(Map<String, dynamic> target, List<Map<String, dynamic>> all)` (area & tanggal sama, selisih jam < 3 jam / 180 menit, keduanya status bukan `done`/`cancelled`), tombol **Selesai** (`done`) untuk `confirmed`, tombol **Cancel** (`cancelled` + dialog konfirmasi) untuk `new`/`confirmed`.

- [ ] **Step 1: Write the failing test in `app-kasir/test/reservations_screen_test.dart`**

Tambahkan test untuk:
1. Dua reservasi di area `Indoor`, tanggal sama, jam `14:00` dan `16:00` (belum `done`/`cancelled`) → badge `Potensi bentrok` tampil; yang jaraknya >= 3 jam atau sudah `done` → tidak tampil.
2. Status `confirmed` → tombol `Selesai` tampil dan panggil `PATCH` `done`.
3. Status `new` / `confirmed` → tombol `Cancel` tampil, konfirmasi dialog → panggil `PATCH` `cancelled`; jika `wa_sent == false`, tampilkan info di SnackBar.

- [ ] **Step 2: Run test to verify it fails**

Run: `cd app-kasir && flutter test test/reservations_screen_test.dart`
Expected: FAIL.

- [ ] **Step 3: Implement helper bentrok, tombol `Selesai`/`Cancel`, dan info `wa_sent` di `reservations_screen.dart` & `api_client.dart`**

- [ ] **Step 4: Run full verification**

Run:
- `cd backend && go test ./... -count=1`
- `cd frontend && node --test lib/waLink.test.mjs && npx tsc --noEmit && npm run build`
- `cd app-kasir && flutter analyze && flutter test`
Expected: Semua PASS tanpa error.
