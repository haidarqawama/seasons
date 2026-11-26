/// Helper label relatif tanpa paket intl.
///
/// Contoh: `baru saja`, `5 menit lalu`, `2 jam lalu`, `3 hari lalu`.
String relativeTime(DateTime createdAt) {
  final now = DateTime.now();
  final diff = now.difference(createdAt);

  if (diff.inSeconds < 60) {
    return 'baru saja';
  }
  if (diff.inMinutes < 60) {
    return '${diff.inMinutes} menit lalu';
  }
  if (diff.inHours < 24) {
    return '${diff.inHours} jam lalu';
  }
  return '${diff.inDays} hari lalu';
}
