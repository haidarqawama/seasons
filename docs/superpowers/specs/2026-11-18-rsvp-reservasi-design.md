# Design: RSVP di Landing + Aplikasi Kasir (APK)

Tanggal: 2026-11-18
Status: menunggu approval

## Intent

Pengunjung landing Seasons Coffee Malang bisa mengajukan reservasi (RSVP) lewat form.
Data masuk ke backend Go yang sudah ada. Staf kasir melihat daftar reservasi di
aplikasi Android (APK) yang di-install di tab kasir: siapa yang reservasi, untuk kapan
kedatangannya, dan kapan reservasi dibuat.

## Goals

- Form RSVP di landing → `POST` ke backend → tabel `reservations` (SQLite).
- Aplikasi Android native (pilihan user: Flutter) berisi: login admin, daftar
  reservasi lengkap dengan nama, no. HP, jumlah orang, tanggal/jam kedatangan,
  catatan, dan waktu pembuatan.
- Backend berjalan di server lewat `docker-compose` dan terexpose untuk dua klien:
  form landing (publik) dan APK kasir (login).

## Non-goals

- Notifikasi WhatsApp/email otomatis.
- Mengubah/membatalkan reservasi dari aplikasi (aplikasi view-only; status disimpan
  di DB untuk masa depan, UI edit = fase berikutnya).
- Pilihan meja, slot otomatis, atau jumlah kapasitas per jam — RSVP manual, kasir
  mengonfirmasi sendiri.
- Pembayaran/deposit.
- Mode offline APK.

## Constraints

- Landing: edit hanya `frontend/app/page.tsx` dan `frontend/app/globals.css`
  (aturan proyek). `lib/menu.ts` dan `app/varian/` tidak disentuh.
- Backend boleh diubah — permintaan fitur ini secara eksplisit menyentuh backend.
- UI Bahasa Indonesia; landing aksesibilitas AA, CTA ≥44px.
- User yang melakukan `git add`/`commit`/`push`.
- Toolchain APK belum ada di mesin: Flutter SDK + Android SDK belum terinstal —
  instalasi jadi prasyarat sebelum `flutter build apk`.
- Server deploy (`127.0.0.1`) sedang tidak terjangkau; deploy container baru
  menunggu server hidup. Pengembangan & test lokal jalan dulu.

## Approaches

### Bentuk aplikasi kasir

| Opsi | Catatan |
|---|---|
| **APK native (Flutter)** — dipilih user | Satu codebase, UI daftar rapi, build `flutter build apk`. Butuh instalasi SDK. |
| PWA install dari browser | Paling murah, tapi user memilih native. |
| APK WebView | Bungkus web; user memilih native. |

### Flutter vs React Native (diputuskan: Flutter)

Flutter dipilih: toolchain build APK lebih sederhana (satu SDK), cocok untuk app
daftar + login tanpa kode platform khusus. RN tidak menawarkan keunggulan untuk
scope ini.

### Cara APK & landing menjangkau API (diputuskan: proxy Next.js)

- Opsi A (dipilih): Next.js `rewrites` meneruskan `/api/*` → container backend
  (`seasons-api:8080`). Satu origin (`https://example.com`), tanpa
  CORS, tanpa buka port baru di NPM/funnel. APK memakai base URL yang sama.
  (Keputusan user: urusan domain produksi ditunda — yang penting tahap percobaan
  terintegrasi dulu; edit `next.config.mjs` diizinkan.)
- Opsi B: host terpisah di Nginx Proxy Manager — butuh akses manual NPM + SSL
  tambahan, ditolak untuk sekarang.

## The Parts

### 1. Backend (Go + SQLite)

Tabel baru (migrasi `0002_reservations.sql`):

```sql
CREATE TABLE IF NOT EXISTS reservations (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  name          TEXT NOT NULL,
  phone         TEXT NOT NULL,
  party_size    INTEGER NOT NULL,
  reserved_date TEXT NOT NULL,             -- YYYY-MM-DD
  reserved_time TEXT NOT NULL,             -- HH:MM
  note          TEXT NOT NULL DEFAULT '',
  status        TEXT NOT NULL DEFAULT 'new', -- new|confirmed|done|cancelled
  created_at    TEXT NOT NULL DEFAULT (datetime('now'))
);
```

Endpoint:

- `POST /api/v1/reservations` — publik. Body: `name`, `phone`, `party_size`,
  `reserved_date`, `reserved_time`, `note` (opsional). Validasi: nama/phone wajib,
  `party_size` 1–50, tanggal tidak boleh lampau, jam format HH:MM. Rate-limit
  sederhana per IP (mis. 5/menit) agar form tidak disalahkan.
- `GET /api/v1/admin/reservations?date=YYYY-MM-DD` — JWT (pola middleware yang
  sudah ada). Tanpa `date`: semua, urut `reserved_date, reserved_time` menaik;
  dengan `date`: hanya hari itu. Response menyertakan `created_at`.

Pola kode mengikuti yang sudah ada: `model` → `repository` → `handler` → `router`,
response JSON lewat `response.go`, tes integrasi di `router`.

### 2. Deploy backend

- Tambah service `seasons-api` di `docker-compose.yml` (build `./backend`,
  `restart: unless-stopped`, tanpa port publik — hanya diakses jaringan internal
  docker).
- **Secrets (keputusan saya):** `JWT_SECRET` + `ADMIN_PASSWORD` dibaca lewat
  `env_file: .env` di compose — file `.env` hidup di server (`/opt/seasons-coffee/`),
  masuk `.gitignore`, tidak pernah ikut repo. `.env.example` (placeholder) yang
  di-commit. Urutan wajib: siapkan `.env` di server **sebelum** `docker compose
  up` pertama kali, kalau tidak service `seasons-api` gagal start.
- Frontend tambah `rewrites` di `next.config.mjs`: `/api/:path*` →
  `http://seasons-api:8080/api/:path*`.
- Catatan: container lama `seasons-web` di server perlu recreate setelah compose
  berubah (`docker compose up -d --build`) — menunggu server hidup.

### 3. Landing (Next.js)

- Section baru `#rsvp` di `page.tsx` + styling di `globals.css`, mengikuti desain
  hijau Seasons yang ada:
  - Field: Nama, No. HP/WA, Jumlah orang (number 1–50), Tanggal (min = hari ini),
    Jam kedatangan (select jam buka), Catatan (opsional, textarea).
  - Tombol "Kirim RSVP" (≥44px), state loading/success/error inline,
    pesan error Bahasa Indonesia, sukses = konfirmasi ringkas + opsi kirim lagi.
- Tautan "RSVP" di navigasi (anchor ke `#rsvp`, pola scroll yang sudah ada).
- Aksesibilitas: label `<label>` tiap input, `aria-live` untuk pesan status,
  fokus keyboard aman.

### 4. Aplikasi kasir (Flutter)

- Lokasi: folder baru `app-kasir/` di repo ini.
- Dua layar:
  1. **Login** — `POST /api/v1/auth/login` (admin seed yang sudah ada); token
     disimpan lokal (`shared_preferences`).
  2. **Daftar reservasi** — kartu per reservasi: nama, `party_size` orang, no. HP,
     badge tanggal + jam kedatangan, catatan (jika ada), label relatif "dibuat
     5 menit lalu"; filter "Hari ini" / "Semua"; pull-to-refresh + auto-refresh
     tiap 60 detik; tombol logout.
- Konfigurasi base URL di satu tempat (`lib/config.dart`), default
  `https://example.com` (dipakai untuk tahap percobaan; domain
  produksi menyusul — cukup ganti satu nilai ini).
- Build: `flutter build apk --release` →
  `app-kasir/build/app/outputs/flutter-apk/app-release.apk` (file yang di-install
  ke tab kasir).
- Prasyarat mesin: instal Flutter SDK + Android SDK (cmdline-tools, platform-tools,
  build-tools) — sekali saja.

## What's left to the builder

- Detail styling form/kartu mengikuti token warna & tipografi yang sudah ada di
  `globals.css` (hijau Seasons) — builder memilih nilai konkretnya.
- Struktur kode Flutter mengikuti konvensi standar (folder `lib/`, widget kecil,
  error handling jelas).
- Pesan error & teks UI Bahasa Indonesia.
