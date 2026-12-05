/// Format tanggal berbahasa Indonesia tanpa paket `intl`.
library;

const _hari = [
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
  'Minggu',
];

String _dua(int n) => n.toString().padLeft(2, '0');

/// Contoh: `Senin, 23-11-2026`.
String tanggalPanjang(DateTime d) =>
    '${_hari[d.weekday - 1]}, ${_dua(d.day)}-${_dua(d.month)}-${d.year}';

/// Tanggal reservasi (`yyyy-MM-dd`) menjadi `23-11-2026`.
///
/// Sengaja tidak memakai "Hari ini" agar label tanggal di kartu tidak bentrok
/// dengan tombol filter "Hari ini".
String tanggalPendek(String isoDate) {
  final d = DateTime.tryParse(isoDate);
  if (d == null) return isoDate;
  return '${_dua(d.day)}-${_dua(d.month)}-${d.year}';
}

/// Format tanggal & jam lokal singkat dari DateTime, mis. `10-12-2026, 14:20`.
String tanggalJamPendek(DateTime dt) {
  final local = dt.toLocal();
  final jam = _dua(local.hour);
  final menit = _dua(local.minute);
  return '${_dua(local.day)}-${_dua(local.month)}-${local.year}, $jam:$menit';
}
