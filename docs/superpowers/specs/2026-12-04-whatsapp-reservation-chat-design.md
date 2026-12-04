# Desain Integrasi WhatsApp (`whatsmeow`), Tab Chat Kasir, dan Alur Status Reservasi

Tanggal: 2026-12-04  
Status: Menunggu persetujuan user

## 1. Tujuan & Masalah yang Diselesaikan

1. **Mengurangi risiko blokir/spam WhatsApp:** Tamu yang baru mengirim RSVP dari `/rsvp` diarahkan menekan tombol **Konfirmasi via WhatsApp** (`wa.me`) agar tamu mengirim chat duluan ke nomor cafe. Bot hanya membalas atau memberi kabar status reservasi kepada tamu yang memang berinteraksi.
2. **Kabar otomatis saat reservasi di-Accept / di-Cancel:** Saat kasir menekan **Accept** atau **Cancel** di APK, backend mengirim pesan WhatsApp otomatis ke nomor tamu.
3. **Inbox chat sederhana untuk kasir:** Karyawan kasir bisa memantau dan membalas chat masuk dari tab **Chat** di APK kasir tanpa harus memegang HP admin cafe, tanpa menampilkan Status, Calls, Channels, atau Communities.
4. **Kontrol operasional meja di APK:** Kasir bisa menandai reservasi **Selesai** (`done`) atau **Cancel** (`cancelled`), serta melihat peringatan **Potensi bentrok** bila ada dua reservasi pada area dan tanggal yang sama berjarak kurang dari 3 jam.

### Non-Goals & Anti-Goals

- Tidak mendukung broadcast/promo massal.
- Tidak mengunduh atau menyimpan media berat (foto/video/dokumen WA) ke server — hanya pesan teks.
- Tidak menambah container Node.js atau headless browser terpisah yang membebani RAM server (3.2 GB + HDD).
- Perubahan status reservasi di database tidak boleh gagal hanya karena koneksi WA sedang terputus.

## 2. Pilihan Pendekatan

| Opsi | Kelebihan | Kekurangan | Keputusan |
|---|---|---|---|
| **WAHA (container terpisah)** | Ada web UI QR bawaan | Tambah container ~150–250 MB RAM (atau >400 MB untuk WEBJS) di server 3.2 GB | Ditolak |
| **Baileys (Node.js)** | Komunitas besar | Harus merawat 2 bahasa (Go + Node.js), tambah container, tetap harus bangun UI | Ditolak |
| **`whatsmeow` di backend Go + Tab Chat di APK** | Ringan (~20–40 MB RAM), 1 bahasa (Go), pakai SQLite driver yang sudah ada, kasir cukup buka 1 APK | Harus membuat endpoint & UI QR/chat sendiri | **Dipilih** |

## 3. Arsitektur & Komponen

### 3.1. Infrastruktur & Konfigurasi (`docker-compose.yml`, `backend/internal/config`)

- Tambah named volume `seasons-wa-data` di `docker-compose.yml` dan mount ke `seasons-api` pada `/wa` agar sesi Linked Devices bertahan saat deploy/rebuild ulang.
- Tambah konfigurasi di `config.Config`:
  - `WAStorePath` (`WA_STORE_PATH`, default kosong di lokal/test; di Compose di-set `/wa/whatsmeow.db`). Kosong = layanan WA nonaktif agar unit test tetap terisolasi.
  - `WACafePhone` (`WA_CAFE_PHONE`, default `6282330741950` dari nomor cafe `082330741950`) untuk dipakai tombol `wa.me` di `/rsvp`.
- `GET /api/v1/site` ikut menyertakan key `wa_cafe_phone` jika `WA_CAFE_PHONE` terisi.

### 3.2. Database (`backend/migrations/mariadb/0006_wa_messages.sql`)

Tambah tabel `wa_messages`:
- `id BIGINT AUTO_INCREMENT PRIMARY KEY`
- `chat_jid VARCHAR(64) NOT NULL` (contoh: `628123456789@s.whatsapp.net`)
- `sender_name VARCHAR(120) NOT NULL DEFAULT ''`
- `direction ENUM('in', 'out') NOT NULL`
- `body TEXT NOT NULL`
- `wa_msg_id VARCHAR(128) NOT NULL DEFAULT ''`
- `created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP`
- Index pada `(chat_jid, created_at)` dan `(created_at)`.

*(Skema SQLite padanan juga disiapkan bila diperlukan oleh runner test SQLite).*

### 3.3. Backend Layanan `whatsmeow` (`backend/internal/wa/`)

- Membungkus `go.mau.fi/whatsmeow` + `sqlstore` menggunakan driver `modernc.org/sqlite` yang sudah terpasang di `backend/go.mod`.
- **Filter event:** Hanya memproses chat personal 1-on-1 (`@s.whatsapp.net`) yang berisi pesan teks (`Conversation` atau `ExtendedTextMessage`). Abaikan `status@broadcast`, grup (`@g.us`), newsletter/channel (`@newsletter`), calls, dan communities.
- **Manajemen koneksi:** Menyimpan state `connected`, `phone`, dan string `qr` terbaru di memori secara thread-safe. Mendukung reconnect otomatis saat startup jika sesi sudah tersimpan di `/wa/whatsmeow.db`.
- **Helper normalisasi nomor:** Mengubah nomor HP Indonesia (`08...`, `+628...`, `628...`) ke JID `628...@s.whatsapp.net` untuk pengiriman otomatis dari data reservasi.

### 3.4. Endpoint Admin WhatsApp (`backend/internal/router`, `backend/internal/handler/wa.go`)

Semua endpoint di bawah prefix `/api/v1/admin/wa` (dilindungi JWT admin):
- `GET /api/v1/admin/wa/status` → `{ "connected": bool, "phone": string, "qr": string }`
- `POST /api/v1/admin/wa/logout` → memutus sesi WhatsApp dan menghapus kredensial tersimpan agar siap scan QR ulang.
- `GET /api/v1/admin/wa/chats` → daftar thread percakapan terbaru (dikelompokkan per `chat_jid`: nama pengirim, nomor, cuplikan pesan terakhir, waktu, arah pesan).
- `GET /api/v1/admin/wa/chats/{jid}/messages` → daftar pesan untuk satu `chat_jid` (maks 100 pesan terbaru, urut kronologis).
- `POST /api/v1/admin/wa/chats/{jid}/send` → body `{ "body": "..." }`, mengirim teks lewat `whatsmeow` dan mencatatnya ke `wa_messages`.

### 3.5. Integrasi Status Reservasi (`PATCH /api/v1/admin/reservations/{id}`)

- Saat kasir mengubah status reservasi menjadi `confirmed` (**Accept**) atau `cancelled` (**Cancel**), handler mencoba mengirim pesan WA ke nomor tamu:
  - `confirmed`: konfirmasi meja/area sudah disiapkan sesuai tanggal & jam reservasi.
  - `cancelled`: pemberitahuan sopan bahwa reservasi dibatalkan/belum dapat dipenuhi.
- Response `PATCH` tetap sukses (`200 OK`) walau WA belum terhubung atau gagal kirim, dan menyertakan `{ "status": "...", "wa_sent": bool, "wa_error": "..." }` agar APK bisa memberi info ke kasir.

### 3.6. Landing Page `/rsvp` (`frontend/app/rsvp/page.tsx`)

- Setelah `POST /api/v1/reservations` sukses (`201`):
  - Simpan ringkasan reservasi terakhir yang baru dibuat (nama, tanggal, jam, area, jumlah tamu).
  - Tampilkan **modal/overlay di tengah layar dengan background blur** (senada `.rsvp-full-overlay`, `backdrop-filter: blur(...)`) berisi ucapan terima kasih, ringkasan reservasi, tombol utama **Konfirmasi via WhatsApp** mengarah ke `https://wa.me/{wa_cafe_phone}?text={template}` (`target="_blank"`, `rel="noopener noreferrer"`), serta tombol sekunder **Buat Reservasi Lagi** (`resetRsvp`).
  - Jika `wa_cafe_phone` kosong, fallback ke `6282330741950`.

### 3.7. APK Kasir (`app-kasir/`)

1. **Tab ke-4 `Chat` (`HomeScreen` + `wa_chat_screen.dart` + `wa_chat_detail_screen.dart`):**
   - Tambah dependency `qr_flutter` di `pubspec.yaml` untuk merender string QR dari server.
   - Jika `connected == false`: tampilkan kartu status terputus + gambar QR code + auto-refresh status tiap 3 detik sampai terhubung.
   - Jika `connected == true`: tampilkan header status nomor terhubung (plus menu putus sesi/logout WA) dan daftar percakapan. Mengetuk percakapan membuka layar detail chat untuk membaca riwayat dan mengirim balasan teks (polling ringan tiap 5 detik saat layar detail aktif).
2. **Layar `ReservationsScreen`:**
   - Tambah tombol **Selesai** (`done`) pada kartu berstatus `confirmed`.
   - Tambah tombol **Cancel** (`cancelled`) pada kartu berstatus `new` atau `confirmed` (dengan dialog konfirmasi sebelum eksekusi).
   - Tampilkan badge **Potensi bentrok** bila di daftar yang sama ada reservasi lain pada `area` dan `reserved_date` yang sama, selisih jam < 3 jam, dan keduanya belum `done`/`cancelled`.
   - Tampilkan keterangan pada SnackBar jika status tersimpan tetapi `wa_sent == false`.

## 4. Rencana Verifikasi

- **Backend:** Unit test Go untuk normalisasi nomor HP ke JID, filter event pesan non-personal, repository `wa_messages`, endpoint admin `/api/v1/admin/wa/*`, serta `PATCH /api/v1/admin/reservations/{id}` dengan mock pengirim WA (`go test ./... -count=1`).
- **Frontend:** Unit test helper pembentuk link `wa.me` + `npx tsc --noEmit` + `npm run build`.
- **Flutter:** `flutter analyze`, unit/widget test untuk layar `Chat`, `ReservationsScreen` (tombol Selesai/Cancel + badge Potensi bentrok), dan `HomeScreen` 4 tab (`flutter test`).
