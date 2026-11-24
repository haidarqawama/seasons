# RSVP Landing + APK Kasir — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Form RSVP di landing Seasons Coffee → backend Go (`reservations` di SQLite) → daftar reservasi dibaca staf kasir lewat APK Flutter.

**Architecture:** Backend Go bertambah satu tabel + dua endpoint (publik POST, admin GET di bawah JWT). Landing Next.js menambah section `#rsvp` yang `POST /api/v1/reservations` lewat proxy rewrites Next (satu origin, tanpa CORS). APK Flutter (`app-kasir/`) login memakai admin seed yang sudah ada, lalu menampilkan daftar reservasi view-only.

**Tech Stack:** Go 1.x + modernc.org/sqlite + pola `model → repository → handler → router`; Next.js 16 (App Router, `frontend/`); Flutter 3.50 stable + `http` + `shared_preferences`; Docker Compose.

**Spec:** `docs/superpowers/specs/2026-11-18-rsvp-reservasi-design.md`

## Global Constraints

- Landing: edit **hanya** `frontend/app/page.tsx` dan `frontend/app/globals.css` — kecuali `frontend/next.config.mjs` yang diizinkan user untuk `rewrites`. `frontend/lib/menu.ts` dan `app/varian/` **tidak disentuh**.
- UI Bahasa Indonesia (pesan error, label, tombol); landing aksesibilitas AA (label `<label>` per input, `aria-live` untuk status, fokus keyboard aman); CTA ≥44px.
- **User yang melakukan `git add` / `git commit` / `git push`** — plan ini TIDAK punya langkah commit; setiap task cukup diverifikasi lalu dibiarkan di working tree.
- Backend mengikuti pola yang ada: response JSON lewat `writeJSON`/`writeError` di `backend/internal/handler/response.go`, kode di `model → repository → handler → router`, tes integrasi di `backend/internal/router/router_test.go` (helper `newTestServer` sudah ada; seed admin `admin` / `admin123`).
- Secrets (`JWT_SECRET`, `ADMIN_PASSWORD`) hanya lewat `.env` (sudah masuk `.gitignore` baris 4); repo menerima `.env.example` berisi placeholder.
- Default base URL APK: `https://example.com` (tahap percobaan; domain produksi menyusul — ganti satu nilai di `lib/config.dart`).
- Server produksi `127.0.0.1` sedang mati: semua verifikasi lokal; deploy container menunggu server hidup (dicatat, bukan dikerjakan).
- Port lokal: frontend `3000`, backend `8080` (default `PORT`). Jangan mendeport port lain.
- Prasyarat terpenuhi: Flutter 3.50.0 di `~/flutter`, Android SDK di `~/Android/Sdk` (cmdline-tools + lisensi OK).

## Review Focus

Lima kondisi yang paling mungkin menggigit pemakai software ini, dan test yang memepetkannya:

1. **Input tanggal/jam rusak dari form** (tanggal lampau, `party_size` di luar 1–50, jam bukan `HH:MM`) → handler harus balas 400 dengan pesan Indonesia, bukan 500. Ditangkap `TestCreateReservation` (Task 2): kasus `2020-01-01`, `party_size` 0 & 51, jam `25:99`.
2. **Rate limit di belakang proxy** — tanpa `X-Forwarded-For`, semua pengunjung terlihat sebagai satu IP (container Next) sehingga 5/menit memblokir form asli. Handler WAJIB memakai IP pertama dari `X-Forwarded-For` bila ada, fallback `RemoteAddr`; tes `TestCreateReservation` mengirim header tersebut lalu membuktikan limit tetap 5/menit per IP.
3. **Endpoint admin bocor tanpa JWT** → 401. Ditangkap `TestAdminListReservations` (Task 3): request tanpa token, token salah, token valid.
4. **Backend mati / jaringan putus saat submit form** → pesan error inline (bukan crash, form tidak kosong begitu saja). Diverifikasi smoke Playwright di Task 5 (matikan backend, submit, asserted pesan error tampil).
5. **Urutan & filter daftar salah** (reservasi bukan menaik per tanggal-jam; filter "hari ini" melewatkan reservasi) → ditangkap tes urutan + `?date=` di Task 3, dan widget test filter di Task 9.

---

## File Structure

| File | Tanggung jawab |
|---|---|
| `backend/migrations/0002_reservations.sql` | Skema tabel `reservations` (embed otomatis `*.sql`) |
| `backend/internal/model/reservation.go` | Struct `Reservation` |
| `backend/internal/repository/reservation.go` | `Create`, `List(ctx, date)` |
| `backend/internal/handler/reservation.go` | `CreateReservation` (validasi + rate limit), `AdminListReservations` |
| `backend/internal/handler/handler.go`, `backend/main.go` | Wiring repository baru ke `Deps`/`Handler` |
| `backend/internal/router/router.go` | Dua route baru |
| `backend/internal/router/router_test.go` | Tes integrasi POST + GET admin |
| `frontend/next.config.mjs` | `rewrites /api/*` → backend (env `API_BACKEND_URL`) |
| `frontend/app/page.tsx` | Link nav RSVP + section `#rsvp` (form) |
| `frontend/app/globals.css` | Styling form RSVP |
| `docker-compose.yml` | Service `seasons-api` + env backend untuk `seasons-web` |
| `.env.example` | Placeholder `JWT_SECRET`, `ADMIN_PASSWORD` |
| `app-kasir/lib/config.dart` | Base URL (satu-satunya tempat) |
| `app-kasir/lib/models/reservation.dart` | Model JSON dari backend |
| `app-kasir/lib/services/api_client.dart` | `login`, `fetchReservations` |
| `app-kasir/lib/services/auth_store.dart` | Simpan/hapus token (shared_preferences) |
| `app-kasir/lib/screens/login_screen.dart` | Layar login |
| `app-kasir/lib/screens/reservations_screen.dart` | Daftar + filter + refresh + logout |
| `app-kasir/lib/main.dart` | Bootstrap: token tersimpan → langsung daftar |
| `app-kasir/test/*` | Unit + widget test |

---

### Task 1: Skema + model + repository reservasi

**Files:**
- Create: `backend/migrations/0002_reservations.sql`
- Create: `backend/internal/model/reservation.go`
- Create: `backend/internal/repository/reservation.go`

**Interfaces:**
- Consumes: pola `ReviewRepository` di `backend/internal/repository/review.go` (kolom eksplisit, `row.Scan`).
- Produces (dipakai Task 2 & 3):
  - `repository.NewReservationRepository(db *sql.DB) *ReservationRepository`
  - `(*ReservationRepository) Create(ctx context.Context, res *model.Reservation) error` — mengisi `res.ID` (LastInsertId) dan `res.CreatedAt`.
  - `(*ReservationRepository) List(ctx context.Context, date string) ([]model.Reservation, error)` — `date == ""` = semua, selain itu filter `reserved_date = date`; selalu `ORDER BY reserved_date ASC, reserved_time ASC, id ASC`.
  - Struct `model.Reservation` dengan tag JSON persis: `id`, `name`, `phone`, `party_size`, `reserved_date`, `reserved_time`, `note`, `status`, `created_at`.

- [ ] **Step 1: Tulis migrasi `0002_reservations.sql`**

SQL dari spec, dengan satu penyesuaian teknis: `created_at` pakai `DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP` (bukan `TEXT` + `datetime('now')`) supaya scan ke `time.Time` konsisten dengan tabel `reviews` yang sudah terbukti jalan:

```sql
CREATE TABLE IF NOT EXISTS reservations (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  name          TEXT NOT NULL,
  phone         TEXT NOT NULL,
  party_size    INTEGER NOT NULL,
  reserved_date TEXT NOT NULL,
  reserved_time TEXT NOT NULL,
  note          TEXT NOT NULL DEFAULT '',
  status        TEXT NOT NULL DEFAULT 'new',
  created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
```

- [ ] **Step 2: Buat `model/reservation.go`**

```go
type Reservation struct {
	ID           int64     `json:"id"`
	Name         string    `json:"name"`
	Phone        string    `json:"phone"`
	PartySize    int       `json:"party_size"`
	ReservedDate string    `json:"reserved_date"` // YYYY-MM-DD
	ReservedTime string    `json:"reserved_time"` // HH:MM
	Note         string    `json:"note"`
	Status       string    `json:"status"` // new|confirmed|done|cancelled
	CreatedAt    time.Time `json:"created_at"`
}
```

- [ ] **Step 3: Buat `repository/reservation.go`**

`reservationColumns = "id, name, phone, party_size, reserved_date, reserved_time, note, status, created_at"`. `Create` menulis INSERT dengan `created_at` default DB, lalu `LastInsertId` → `res.ID`, dan `res.CreatedAt` di-set `time.Now().UTC()` agar konsisten dengan respons 201 (nilai DB hanya selisih detik, tidak dipakai ulang). `List` mengikuti kontrak di blok Interfaces.

- [ ] **Step 4: Verifikasi build**

Run: `cd backend && go build ./... && go vet ./...`
Expected: exit 0, tanpa output. (Perilaku diuji integrasi di Task 2–3 lewat `router_test`.)

---

### Task 2: Endpoint publik `POST /api/v1/reservations` (TDD)

**Files:**
- Test: `backend/internal/router/router_test.go` (tambah test)
- Create: `backend/internal/handler/reservation.go`
- Modify: `backend/internal/handler/handler.go` (tambah `Reservations` ke `Deps` + `Handler`)
- Modify: `backend/main.go` (buat repository, masukkan ke `Deps`)
- Modify: `backend/internal/router/router.go` (route publik)

**Interfaces:**
- Consumes: `NewReservationRepository`, `Create`, `model.Reservation` (Task 1); `decodeJSON`, `writeJSON`, `writeError`, `trim` (`response.go`).
- Produces:
  - Route: `POST /api/v1/reservations` (publik, tanpa JWT).
  - Body masuk JSON: `name`, `phone`, `party_size`, `reserved_date`, `reserved_time`, `note` (opsional).
  - Respons sukses: `201` + objek `model.Reservation` utuh (pola `AdminCreateReview`).
  - Rate limiter: 5 request/menit per IP, `429` + `{"error": "terlalu banyak permintaan, coba lagi nanti"}`.

- [ ] **Step 1: Tulis tes yang gagal — `TestCreateReservation` di `router_test.go`**

Kasus dalam satu test (pakai `newTestServer(t)` yang ada; buat helper lokal `postJSON` bila belum ada):

- Valid: `{"name":"Budi","phone":"08123","party_size":4,"reserved_date":"<besok>","reserved_time":"18:30","note":"dekat jendela"}` → **201**, body punya `id > 0`, `status == "new"`, `created_at` terisi. Tanggal `besok` dihitung dari `time.Now().AddDate(0,0,1).Format("2006-01-02")`.
- `name` kosong → 400; `phone` kosong → 400.
- `party_size` 0 → 400; `party_size` 51 → 400.
- `reserved_date` `"2020-01-01"` → 400 (tanggal lampau).
- `reserved_time` `"25:99"` → 400.
- Rate limit: 5 request valid beruntun dengan header `X-Forwarded-For: 203.0.113.7` → semuanya 201; request ke-6 dengan IP sama → **429**; request ke-6 dengan IP berbeda (`203.0.113.8`) → 201.

- [ ] **Step 2: Jalankan tes, pastikan GAGAL**

Run: `cd backend && go test ./internal/router/ -run TestCreateReservation -v`
Expected: FAIL — route belum ada (404 / kompilasi).

- [ ] **Step 3: Implementasi handler + wiring**

`backend/internal/handler/reservation.go`:
- `type reservationRequest struct` — pointer/required sesuai kebutuhan validasi (`Name`, `Phone`, `PartySize`, `ReservedDate`, `ReservedTime`, `Note *string`).
- `func (h *Handler) CreateReservation(w, r)`:
  - `decodeJSON` → `trim` nama/phone; validasi pesan Indonesia: `"nama wajib diisi"`, `"no. HP wajib diisi"`, `"jumlah orang harus antara 1 sampai 50"`, `"tanggal tidak valid"`, `"tanggal tidak boleh hari lampau"`, `"jam tidak valid"` (format `HH:MM` via `time.Parse("15:04", …)`; tanggal via `time.Parse("2006-01-02", …)` dan `>= time.Now().Format("2006-01-02")`).
  - Rate limit: `const reservationRateLimit = 5`, window `time.Minute`; IP = header `X-Forwarded-For` (bagian pertama, `strings.Split(...)[0]`) bila ada, fallback host `r.RemoteAddr` (`net.SplitHostPort`); penyimpanan `map[string][]time.Time` + `sync.Mutex` di file itu (method kecil `allowReservation(ip string) bool`).
  - Sukses: `h.reservations.Create(...)` → `writeJSON(w, http.StatusCreated, res)`.
- Tambah `Reservations *repository.ReservationRepository` ke `Deps` dan field ke `Handler` + `main.go` (buat setelah repository lain).
- `router.go`: `mux.HandleFunc("POST /api/v1/reservations", h.CreateReservation)` di blok Publik.

- [ ] **Step 4: Jalankan tes, pastikan LULUS**

Run: `cd backend && go test ./internal/router/ -run TestCreateReservation -v && go test ./... && go vet ./...`
Expected: PASS semua, exit 0.

---

### Task 3: Endpoint admin `GET /api/v1/admin/reservations` (TDD)

**Files:**
- Test: `backend/internal/router/router_test.go` (tambah test)
- Modify: `backend/internal/handler/reservation.go` (tambah `AdminListReservations`)
- Modify: `backend/internal/router/router.go` (route di mux admin)

**Interfaces:**
- Consumes: `List(ctx, date)` (Task 1); `middleware.RequireAuth` sudah membungkus seluruh `/api/v1/admin/`; helper login yang ada (atau POST `/api/v1/auth/login` dengan `admin`/`admin123` untuk ambil token).
- Produces:
  - `GET /api/v1/admin/reservations?date=YYYY-MM-DD` → `200` `{"items": [ …Reservation ]}`.
  - Tanpa `date` = semua; `date` kosong formatnya harus `2006-01-02` (salah → 400 `"format tanggal tidak valid"`).
  - Respons menyertakan `created_at` (bawaan struct).

- [ ] **Step 1: Tulis tes yang gagal — `TestAdminListReservations`**

Pakai `newTestServer(t)`:
- Insert 3 reservasi lewat `POST /api/v1/reservations` dengan tanggal berbeda dan jam terbalik (mis. tanggal A jam `19:00`, tanggal A jam `11:00`, tanggal B jam `10:00`).
- Tanpa `Authorization` → **401**.
- `Authorization: Bearer salah` → **401**.
- Token valid (login `admin`/`admin123`) → 200; `items` urut menaik: A `11:00`, A `19:00`, B `10:00`; setiap item punya `created_at`.
- `?date=<tanggal A>` → hanya 2 item tanggal A.
- `?date=31-12-2026` → 400.

- [ ] **Step 2: Jalankan tes, pastikan GAGAL**

Run: `cd backend && go test ./internal/router/ -run TestAdminListReservations -v`
Expected: FAIL (route belum ada).

- [ ] **Step 3: Implementasi**

- `AdminListReservations`: baca query `date` (`r.URL.Query().Get`), validasi format bila terisi (pesan `"format tanggal tidak valid"`), `h.reservations.List(...)`, balas `map[string]any{"items": items}`.
- `router.go`: di `admin` mux tambah `admin.HandleFunc("GET /api/v1/admin/reservations", h.AdminListReservations)`.

- [ ] **Step 4: Jalankan tes, pastikan LULUS**

Run: `cd backend && go test ./... && go vet ./...`
Expected: PASS, exit 0.

---

### Task 4: Proxy `rewrites` Next.js → backend

**Files:**
- Modify: `frontend/next.config.mjs`

**Interfaces:**
- Produces: `GET/POST /api/*` di origin Next diteruskan ke backend; tujuan dibaca dari env `API_BACKEND_URL`, default `http://localhost:8080` (dev lokal). Dipakai Task 5 (form) dan Task 11 (E2E).

- [ ] **Step 1: Tambah blok `rewrites`**

```js
async rewrites() {
  const backend = process.env.API_BACKEND_URL || "http://localhost:8080";
  return [{ source: "/api/:path*", destination: `${backend}/api/:path*` }];
},
```

Komentar singkat: tujuan memakai env supaya di Docker `seasons-api:8080`, di lokal `localhost:8080`.

- [ ] **Step 2: Verifikasi proxy hidup**

Run:
```bash
cd backend && PORT=8080 go run . &   # lalu di tab lain
cd frontend && npm run dev &                    # port 3000
curl -s http://localhost:3000/api/v1/health
```
Expected: respons JSON sehat dari backend (bukan 404 Next). Setelah itu matikan kedua proses (`ss -ltnp | grep -E ':3000 |:8080 '` → pid → kill).

---

### Task 5: Form RSVP di landing

**Files:**
- Modify: `frontend/app/page.tsx` (link nav + section `#rsvp` + logika submit)
- Modify: `frontend/app/globals.css` (styling)

**Interfaces:**
- Consumes: proxy Task 4 (`POST /api/v1/reservations` relative path); pola `scrollToSection` link nav yang ada (baris ~349–351); token warna hijau Seasons di `globals.css`.
- Produces: section `#rsvp` di landing — target link nav "RSVP".

- [ ] **Step 1: Link nav**

Di `<nav aria-label="Main navigation">` tambah `<a href="#rsvp" onClick={scrollToSection}>RSVP</a>` setelah "Visit".

- [ ] **Step 2: Section `#rsvp` + state submit di `page.tsx`**

- State: `status: "idle" | "loading" | "success" | "error"` + `message: string` + object nilai form.
- Field (id = name form, `<label htmlFor>` wajib tiap field):
  - `name` (text, required, autocomplete="name")
  - `phone` (tel, required, autocomplete="tel", placeholder `08…`)
  - `party_size` (number, min 1, max 50, required, value awal 2)
  - `reserved_date` (date, required, `min` = hari ini menurut **waktu lokal** — `new Date().toLocaleDateString("sv-SE")` menghasilkan `YYYY-MM-DD` lokal; jangan `toISOString()` yang memakai UTC dan bisa melompat sehari saat pagi WIB)
  - `reserved_time` (select required; opsi **10:00–23:30 tiap 30 menit lalu 00:00, 00:30, 01:00** — jam buka "Setiap hari, 10.00 – 01.00 WIB" dari `frontend/lib/menu.ts:34`); jam `00:00–01:00` diberi label `(hari berikutnya)`.
  - `note` (textarea, opsional, `maxLength 300`)
- Submit: `fetch("/api/v1/reservations", { method: "POST", headers: {"Content-Type":"application/json"}, body: JSON.stringify(...) })` — tangkap `!res.ok` dan `catch` jaringan.
- Salin:
  - Tombol: `Kirim RSVP` / saat loading `Mengirim…` (disabled, `aria-busy`).
  - Sukses: `RSVP terkirim! Kami akan menghubungi Anda untuk konfirmasi.` + tombol `Kirim RSVP lain`.
  - Error 400 (ada `error` di body): tampilkan pesan backend apa adanya. Error jaringan: `Gagal mengirim RSVP. Periksa koneksi Anda lalu coba lagi.`
- Aksesibilitas: elemen pesan `role="status" aria-live="polite"`; fokus kembali ke pesan setelah sukses; input error dapat `aria-invalid`.

- [ ] **Step 3: Styling di `globals.css`**

Section `#rsvp` mengikuti token hijau yang ada (grid/kartu serupa section `#visit`), tinggi CTA ≥44px (`min-height: 44px`), field kontras AA, fokus terlihat. Layout nyaman di mobile (≤767) maupun desktop.

- [ ] **Step 4: Verifikasi build + smoke browser**

Run: `cd frontend && npm run build` → exit 0.

Smoke Playwright (backend + frontend hidup, Task 4):
- Isi form valid → pesan sukses tampil.
- Matikan backend → submit lagi → pesan **error jaringan** tampil, form tidak kosong.
- Keyboard: Tab dari field terakhir sampai tombol, Enter submit.

---

### Task 6: Docker Compose `seasons-api` + `.env.example`

**Files:**
- Modify: `docker-compose.yml`
- Create: `.env.example`

**Interfaces:**
- Consumes: `backend/Dockerfile` yang sudah ada; proxy Task 4 (`API_BACKEND_URL`).
- Produkes: stack siap `docker compose up` di server (menunggu server hidup).

- [ ] **Step 1: Tambah service + env**

`docker-compose.yml`:

```yaml
  seasons-api:
    build: ./backend
    container_name: seasons-api
    env_file: .env
    restart: unless-stopped
    # Tanpa ports: hanya diakses jaringan internal docker + seasons-web
```

Service `seasons-web` bertambah:

```yaml
    environment:
      API_BACKEND_URL: http://seasons-api:8080
```

- [ ] **Step 2: `.env.example`**

```
# Salin ke .env di server (docker compose) SEBELUM up pertama — .env tidak ikut repo.
JWT_SECRET=ganti-dengan-acak-panjang
ADMIN_PASSWORD=ganti-dengan-password-admin
```

- [ ] **Step 3: Verifikasi konfigurasi**

Run: `docker compose config --quiet`
Expected: exit 0 tanpa error YAML. (Build image + `up` penuh menunggu server hidup — dicatat di laporan akhir.)

---

### Task 7: Scaffold Flutter + API client (TDD unit)

**Files:**
- Create: `app-kasir/` (hasil `flutter create`)
- Create: `app-kasir/lib/config.dart`, `app-kasir/lib/models/reservation.dart`, `app-kasir/lib/services/api_client.dart`
- Test: `app-kasir/test/reservation_test.dart`, `app-kasir/test/api_client_test.dart`

**Interfaces:**
- Consumes: response backend — login `{"token","token_type","username","expires_at"}`; list `{"items":[…]}` dengan JSON snake_case `party_size`, `reserved_date`, `reserved_time`, `created_at`.
- Produkes:
  - `const String apiBaseUrl = String.fromEnvironment("API_BASE_URL", defaultValue: "https://example.com");` di `lib/config.dart` — **satu-satunya** tempat base URL.
  - `class Reservation` + `factory Reservation.fromJson(Map<String, dynamic> json)`.
  - `class ApiClient { ApiClient({http.Client? client, String? baseUrl}); Future<String> login({required String username, required String password}); Future<List<Reservation>> fetchReservations({required String token, String? date}); }`
  - Error berbahasa Indonesia: `AuthException` (401/salah login), `ApiException` (status tak terduga), `ConnectionException` (jaringan) — dengan `connectionTimeout: Duration(seconds: 10)`.

- [ ] **Step 1: Tulis unit test yang gagal**

`test/reservation_test.dart`: `Reservation.fromJson` menerima contoh JSON backend lengkap (8 field) → semua field cocok; `created_at` ter-parse.

`test/api_client_test.dart` (pakai `http/testing.dart` `MockClient`, tanpa dep tambahan):
- `login` sukses → balas token JSON → return `"tok-123"`; assert method POST + path `/api/v1/auth/login`.
- `login` 401 → `AuthException` berisi teks Indonesia.
- `fetchReservations` → assert header `Authorization: Bearer tok-123`; `date: "2026-11-20"` → URL mengandung `?date=2026-11-20`; JSON `items` 2 entri → list 2 `Reservation`.

- [ ] **Step 2: Jalankan test, pastikan GAGAL**

Run: `cd app-kasir && flutter test`
Expected: FAIL (file belum ada / `flutter create` belum jalan — jalankan scaffold dulu kalau test runner butuh struktur, test tetap gagal karena implementasi belum ada).

- [ ] **Step 3: Scaffold + implement**

```bash
cd "<repo root>" && flutter create --org com.seasonscoffee --project-name app_kasir app-kasir
cd app-kasir && flutter pub add http shared_preferences
```

Tambahkan `lib/config.dart`, `lib/models/reservation.dart`, `lib/services/api_client.dart` sesuai blok Interfaces. Ganti `lib/main.dart` minimal (nanti dirapikan Task 8): `MaterialApp` berbahasa Indonesia, title `Kasir Seasons`.

- [ ] **Step 4: Jalankan test, pastikan LULUS**

Run: `cd app-kasir && flutter test && flutter analyze`
Expected: 0 issue, semua test PASS.

---

### Task 8: Layar login (TDD widget)

**Files:**
- Create: `app-kasir/lib/services/auth_store.dart`
- Create: `app-kasir/lib/screens/login_screen.dart`
- Modify: `app-kasir/lib/main.dart`
- Test: `app-kasir/test/login_screen_test.dart`

**Interfaces:**
- Consumes: `ApiClient.login` + `AuthException` (Task 7).
- Produkes:
  - `class AuthStore { Future<String?> read(); Future<void> write(String token); Future<void> clear(); }` (key `"jwt_token"`).
  - `LoginScreen({ApiClient? apiClient})` — `apiClient` bisa di-inject untuk widget test.
  - Navigasi sukses `pushReplacement` ke `ReservationsScreen` (Task 9 belum ada — untuk Task 8 boleh arahkan ke halaman placeholder `Scaffold(body: Text("Muat daftar…"))` yang diganti di Task 9).

- [ ] **Step 1: Tulis widget test yang gagal**

`test/login_screen_test.dart` (`SharedPreferences.setMockInitialValues({})`):
- Form kosong + tap `Masuk` → `AuthException` ("username dan password wajib diisi" dari backend 400) → teks error tampil, tetap di layar login.
- Isi `admin`/`salah` + `MockClient` balas 401 `{"error":"username atau password salah"}` → teks error tampil.
- Isi `admin`/`admin123` + MockClient balas `{"token":"tok-123",...}` → pindah ke layar daftar/placeholder.

- [ ] **Step 2: Jalankan, pastikan GAGAL**

Run: `cd app-kasir && flutter test test/login_screen_test.dart`
Expected: FAIL.

- [ ] **Step 3: Implement**

Form satu kolom: `TextFormField` username & password (`obscureText`), tombol `Masuk` (`SizedBox(height: 48)`), teks `Kasir Seasons`, teks error `Text` merah (`role`/semantic label). Simpan token via `AuthStore` sebelum navigasi. Ganti `main.dart`: baca token saat startup — ada → daftar, kosong → login.

- [ ] **Step 4: Jalankan, pastikan LULUS**

Run: `cd app-kasir && flutter test && flutter analyze`
Expected: PASS, 0 issue.

---

### Task 9: Layar daftar reservasi (TDD widget)

**Files:**
- Create: `app-kasir/lib/screens/reservations_screen.dart`
- Create: `app-kasir/lib/utils/relative_time.dart` (helper kecil)
- Test: `app-kasir/test/reservations_screen_test.dart`

**Interfaces:**
- Consumes: `fetchReservations(token, date:)` (Task 7), `AuthStore.clear()` (Task 8).
- Produkes: layar utama APK — kartu per reservasi, filter, refresh, logout.

- [ ] **Step 1: Tulis widget test yang gagal**

Dengan `MockClient` + token palsu:
- 2 reservasi (1 hari ini, 1 besok) → keduanya tampil dengan nama & `party_size` ("4 orang") dan badge `reserved_date` + `reserved_time`.
- Filter `Hari ini` → hanya reservasi hari ini (`DateTime.now()` format `2006-01-02`).
- Filter `Semua` → keduanya.
- Tombol `Keluar` → `AuthStore` kosong + kembali ke login.
- Backend error 500 → pesan `Gagal memuat reservasi. Ketuk untuk coba lagi.` + aksi coba lagi (ketuk → request ulang).

- [ ] **Step 2: Jalankan, pastikan GAGAL**

Run: `cd app-kasir && flutter test test/reservations_screen_test.dart`
Expected: FAIL.

- [ ] **Step 3: Implement**

- Kartu: nama (tebal), `party_size orang`, no. HP (bisa `tel:` link), chip `reserved_date` + `reserved_time`, catatan bila `note` tidak kosong, label relatif `created_at` dari helper `relative_time.dart` (mis. `baru saja`, `5 menit lalu`, `2 jam lalu`, `3 hari lalu` — tanpa paket `intl`).
- Chip filter: `Hari ini` / `Semua` (default `Hari ini`; `Hari ini` memanggil API dengan `date=YYYY-MM-DD`, `Semua` tanpa date).
- `RefreshIndicator` pull-to-refresh; `Timer.periodic(Duration(seconds: 60))` refresh senyap — batalkan di `dispose`; hanya refresh kalau layar masih ter-mount dan token masih ada.
- AppBar: judul `Reservasi`, tombol `Keluar` (≥44px) → `AuthStore.clear()` → `pushReplacement` login.
- Layout nyaman di layar 360px (HP kasir) — padding cukup, tanpa overflow.

- [ ] **Step 4: Jalankan, pastikan LULUS**

Run: `cd app-kasir && flutter test && flutter analyze`
Expected: PASS, 0 issue.

---

### Task 10: Build APK release

**Files:**
- Modify: `app-kasir/android/app/build.gradle.kts` bila `flutter analyze` menandai masalah signing (release pakai debug signing cukup untuk tahap percobaan — catat bila perlu).

**Interfaces:**
- Consumes: seluruh Task 7–9.
- Produkes: `app-kasir/build/app/outputs/flutter-apk/app-release.apk`.

- [ ] **Step 1: Build**

Run: `cd app-kasir && flutter build apk --release`
Expected: `Gradle task app:assembleRelease completed successfully`, file APK ada dengan ukuran wajar (≥5 MB).

- [ ] **Step 2: Catat hasil**

Verifikasi path file: `ls -la app-kasir/build/app/outputs/flutter-apk/app-release.apk`. (Install ke tab kasir = langkah manual user.)

---

### Task 11: Smoke end-to-end lokal

**Files:** tidak ada perubahan kode — murni verifikasi.

- [ ] **Step 1: Nyalankan stack lokal**

Backend: `cd backend && PORT=8080 go run .` (background).
Frontend: `cd frontend && npm run dev` (background, port 3000).

- [ ] **Step 2: Alur tamu → kasir lewat proxy**

- Submit form RSVP valid lewat browser (atau `curl -X POST http://localhost:3000/api/v1/reservations -H 'Content-Type: application/json' -d '{"name":"Uji","phone":"0811","party_size":2,"reserved_date":"<besok>","reserved_time":"18:00","note":""}'`) → **201**.
- Login: `curl -X POST http://localhost:3000/api/v1/auth/login -d '{"username":"admin","password":"admin123"}'` → `token`.
- `curl http://localhost:3000/api/v1/admin/reservations -H 'Authorization: Bearer <token>'` → item uji muncul di `items`.
- Tanpa token → 401.

Expected: seluruh rantai tamu → Next proxy → backend → JWT admin bekerja.

- [ ] **Step 3: Matikan proses**

Kill pid di port 3000 dan 8080 (`ss -ltnp`).

---

## Catatan Deploy (setelah server hidup)

1. Di server: buat `/opt/seasons-coffee/.env` (isi nilai asli dari `.env.example`) **sebelum** `docker compose up` pertama — kalau tidak, `seasons-api` gagal start.
2. `git pull` → `docker compose up -d --build` (recreate `seasons-web` + buat `seasons-api`).
3. Nginx Proxy Manager: pastikan forward `172.17.0.1:3000` + SSL aktif (sisa manual user) — proxy Next menangani `/api/*`, tidak perlu route NPM baru.
4. Set domain produksi ada: ganti `apiBaseUrl` di `app-kasir/lib/config.dart` lalu build ulang APK.
