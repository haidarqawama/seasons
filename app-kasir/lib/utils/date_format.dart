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

const _bulan = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

const _bulanPendek = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

/// Contoh: `Senin, 23 November 2026`.
String tanggalPanjang(DateTime d) =>
    '${_hari[d.weekday - 1]}, ${d.day} ${_bulan[d.month - 1]} ${d.year}';

/// Tanggal reservasi (`yyyy-MM-dd`) menjadi label pendek, mis. `23 Nov`.
///
/// Sengaja tidak memakai "Hari ini" agar label tanggal di kartu tidak bentrok
/// dengan tombol filter "Hari ini".
String tanggalPendek(String isoDate) {
  final d = DateTime.tryParse(isoDate);
  if (d == null) return isoDate;
  return '${d.day} ${_bulanPendek[d.month - 1]}';
}

/// Format tanggal & jam lokal singkat dari DateTime, mis. `10 Des, 14:20`.
String tanggalJamPendek(DateTime dt) {
  final local = dt.toLocal();
  final jam = local.hour.toString().padLeft(2, '0');
  final menit = local.minute.toString().padLeft(2, '0');
  return '${local.day} ${_bulanPendek[local.month - 1]}, $jam:$menit';
}
