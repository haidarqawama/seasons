# Seasons — Aplikasi Kasir

Aplikasi Flutter untuk staf Seasons Coffee: login, memantau reservasi hari ini
atau semua reservasi, menghubungi tamu, dan keluar dari akun.

## Fitur

- Login dengan akun kasir (JWT disimpan di perangkat).
- Daftar reservasi dengan filter **Hari ini** / **Semua**.
- Muat ulang otomatis tiap 60 detik dan tarik-untuk-menyegarkan.
- Tombol **Hubungi** untuk menelepon tamu langsung dari kartu reservasi.
- Sesi kedaluwarsa (HTTP 401) otomatis menghapus token dan kembali ke login.
- Tema terang dan gelap mengikuti pengaturan perangkat.

## Prasyarat

- Flutter 3.50 atau lebih baru.
- Android SDK / emulator untuk menjalankan APK.
- Backend Seasons berjalan dan dapat diakses dari perangkat.

## Konfigurasi API

Base URL diisi saat run/build lewat `--dart-define-from-file`, bukan diubah
manual di kode.

| File | Nilai | Dipakai untuk |
| --- | --- | --- |
| `env/dev.env` | `http://10.0.2.2:8080` | emulator Android ke backend lokal |
| `env/prod.env` | `https://example.com` | APK produksi |

Tanpa file env, `lib/config.dart` memakai `http://10.0.2.2:8080`.

`10.0.2.2` adalah alamat host dari dalam emulator Android. Untuk perangkat
fisik, ganti dengan IP komputer di jaringan yang sama.

## Menjalankan (development)

1. Jalankan backend dari folder `backend`:

   ```bash
   go run ./cmd/server
   ```

2. Jalankan aplikasi:

   ```bash
   ./scripts/run_dev.sh
   ```

   Setara dengan:

   ```bash
   flutter run --dart-define-from-file=env/dev.env
   ```

## Build APK release

```bash
./scripts/build_release.sh
```

Hasil: `build/app/outputs/flutter-apk/app-release.apk`.

## Pemeriksaan

```bash
flutter analyze
flutter test
```

## Struktur

```
lib/
  config.dart                  # base URL dari --dart-define
  main.dart                    # tema, splash, routing awal
  models/reservation.dart      # model respons backend
  screens/login_screen.dart
  screens/reservations_screen.dart
  services/api_client.dart
  services/auth_store.dart
  theme/app_theme.dart         # palet Seasons + tema Material 3
  utils/date_format.dart
  utils/relative_time.dart
  widgets/brand_mark.dart      # logo dari assets/images/logo_seasons.png
assets/images/logo_seasons.png
env/dev.env
env/prod.env
scripts/run_dev.sh
scripts/build_release.sh
```

## Akun development

Backend contoh memakai `admin` / `admin123`. Ganti kredensial dan `JWT_SECRET`
sebelum dipakai di produksi.
