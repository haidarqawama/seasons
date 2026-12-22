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

Base URL diisi saat run/build lewat `--dart-define-from-file` atau
`--dart-define`, bukan diubah manual di kode. File env tidak disimpan di repo.
Buat sendiri di mesin lokal (sudah masuk `.gitignore`):

| File lokal | Nilai | Dipakai untuk |
| --- | --- | --- |
| `env/dev.env` | `API_BASE_URL=http://10.0.2.2:8080` | emulator Android ke backend lokal |
| `env/prod.env` | `API_BASE_URL=https://domain-backend-produksi` | APK produksi |

Tanpa file env, `scripts/run_dev.sh` memakai `http://10.0.2.2:8080` dan
`scripts/build_release.sh` membaca variabel `API_BASE_URL` dari shell.

File `android/app/google-services.json` (Firebase) juga tidak disimpan di repo;
ambil dari Firebase Console proyek sendiri sebelum build APK.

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
   # atau tanpa file env:
   flutter run --dart-define=API_BASE_URL=http://10.0.2.2:8080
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
scripts/run_dev.sh
scripts/build_release.sh
```

## Akun development

Backend contoh memakai `admin` / `admin123`. Ganti kredensial dan `JWT_SECRET`
sebelum dipakai di produksi.
