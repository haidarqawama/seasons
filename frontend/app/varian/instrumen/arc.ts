/**
 * Geometri busur instrumen.
 *
 * Busur ini menggambar rentang nyata jam buka Seasons: 10.00 → 01.00.
 * Lima belas jam dipetakan ke setengah lingkaran penuh (180°), jadi
 * satu jam = 12° dan satu menit = 0,2°.
 *
 *   u = 0    → 10.00 (ujung kiri, horizontal)
 *   u = 0.5  → 17.30 (puncak busur, tegak lurus)
 *   u = 1    → 01.00 (ujung kanan, horizontal)
 *
 * Semua angka di sini dipakai bersama oleh dial besar di hero, busur jam
 * buka di seksi 01, dan mesin gerak (InstrumenRig). Tidak ada nilai
 * geometri yang dipaku di CSS.
 */

export const DIAL = {
  cx: 500,
  cy: 500,
  r: 430,
  /** Kotak gambar: 1000 x 560 memberi ruang angka di luar busur (r + 30). */
  viewBox: "0 0 1000 560",
} as const;

/** Setengah lingkaran dari u0 ke u1 (0..1) pada radius r. */
export function arcPath(
  u0: number,
  u1: number,
  r: number,
  cx: number = DIAL.cx,
  cy: number = DIAL.cy,
): string {
  const a = pt(u0, r, cx, cy);
  const b = pt(u1, r, cx, cy);
  // Busur di sini tidak pernah melebihi 180°, jadi large-arc-flag selalu 0.
  return `M ${a.x.toFixed(2)} ${a.y.toFixed(2)} A ${r} ${r} 0 0 1 ${b.x.toFixed(2)} ${b.y.toFixed(2)}`;
}

/** Satu titik di busur: u 0..1 → koordinat layar. */
export function pt(
  u: number,
  r: number,
  cx: number = DIAL.cx,
  cy: number = DIAL.cy,
): { x: number; y: number } {
  const a = Math.PI * Math.min(1, Math.max(0, u));
  return { x: cx - Math.cos(a) * r, y: cy - Math.sin(a) * r };
}

/** Menit sejak 10.00 untuk satu titik busur (0 → 10.00, 900 → 01.00). */
export function menitDiBusur(p: number): number {
  return 600 + Math.min(1, Math.max(0, p)) * 900;
}

/** "10:00" … "01:00" — nilai jam di satu titik busur. */
export function jamBusur(p: number): string {
  const total = Math.round(menitDiBusur(p));
  const h = Math.floor(total / 60) % 24;
  const m = total % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/** Penanda fase di busur, urut dari 10.00. Dipakai dial dan legend. */
export const FASE = [
  { u: 0, jam: "10.00", nama: "Siang", mulai: 600 },
  { u: 0.5, jam: "17.30", nama: "Senja", mulai: 1050 },
  { u: 0.8, jam: "22.00", nama: "Malam", mulai: 1320 },
  { u: 1, jam: "01.00", nama: "Tutup", mulai: 1500 },
] as const;

/** Nama fase untuk satu titik busur, dibaca dari jamnya sendiri. */
export function namaFase(p: number): string {
  const m = menitDiBusur(p);
  let nama: string = FASE[0].nama;
  for (const fase of FASE) if (m >= fase.mulai - 0.5) nama = fase.nama;
  return nama;
}
