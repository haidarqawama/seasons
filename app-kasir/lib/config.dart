/// Konfigurasi aplikasi kasir Seasons Coffee.
///
/// `API_BASE_URL` diisi lewat `--dart-define-from-file`:
/// - dev  : `flutter run --dart-define-from-file=env/dev.env`
/// - prod : `flutter build apk --release --dart-define-from-file=env/prod.env`
///
/// Nilai default dipakai agar `flutter run` dari Android Studio tetap terhubung
/// ke backend lokal di emulator.
const String apiBaseUrl = String.fromEnvironment(
  'API_BASE_URL',
  defaultValue: 'https://triple-h.tail1aee32.ts.net',
);
