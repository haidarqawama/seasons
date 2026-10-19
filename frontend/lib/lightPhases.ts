/**
 * Sumbu cahaya Seasons: tiga fase dari jam buka nyata 10.00 → 01.00.
 *
 * Satu nilai `progress` (0 → 1) mewakili posisi pengunjung di busur:
 *
 *   progress 0.00  →  10.00  · Pintu        (paling terang)
 *   progress 0.50  →  17.30  · Lampu dinyalakan (senja)
 *   progress 1.00  →  23.00  · Malam        (gelap-hangat)
 *
 * Nilai warna diambil apa adanya dari tabel spec
 * (docs/superpowers/specs/2026-10-19-seasons-landing-redesign-design.md bagian 5).
 * Rasio kontras di komentar dihitung memakai rumus WCAG 2.1, bukan diperkirakan;
 * pembuktian angkanya ada di /tmp/opencode/verifikasi-seasons/contrast.py.
 *
 * Aturan pemakaian: permukaan boleh bergerak, teks tidak menempel padanya.
 * Semua teks duduk di alas kertas (`paper`), dan kertas itu selalu terang di
 * ketiga fase — itulah yang menjaga menu, harga, dan CTA tetap terbaca.
 */

export type PhaseId = "day" | "dusk" | "night";

export type LightPhase = {
  id: PhaseId;
  /** nomor urut untuk label seksi */
  no: string;
  /** nama fase seperti dipakai di halaman */
  name: string;
  /** jam yang diwakili fase ini */
  clock: string;
  /** titik fase di busur 0..1 */
  at: number;

  /* permukaan — dipakai lapisan latar yang di-crossfade */
  surface: string;
  surface2: string;
  rule: string;
  text: string;
  muted: string;
  accent: string;

  /* pendar: arahnya memang ikut bergerak, bukan hiasan tetap */
  glow: string;
  glowX: number;
  glowY: number;
  glowAlpha: number;
  /** warna pendar lampu dalam; 0 di fase siang karena lampu belum dinyalakan */
  lamp: string;
  lampAlpha: number;

  /* kertas: alas semua teks */
  paper: string;
  paperRule: string;
  paperAccent: string;
};

export const lightPhases: LightPhase[] = [
  {
    id: "day",
    no: "01",
    name: "Pintu",
    clock: "10.00",
    at: 0,
    // permukaan #FBF7F0
    surface: "#fbf7f0",
    surface2: "#f1e7da",
    rule: "#dcd0be",
    // teks utama #023232 → 13.1:1 di permukaan · 11.4:1 di kartu
    text: "#023232",
    // teks kecil #4A6560 → 5.9:1 di permukaan · 5.2:1 di kartu
    muted: "#4a6560",
    // aksen #94472A → 6.2:1. Terra asli #C58D7D cuma 2.1:1, jangan untuk teks
    accent: "#94472a",
    glow: "#ffe9c9",
    glowX: 14,
    glowY: 4,
    glowAlpha: 0.85,
    lamp: "#f0b57a",
    lampAlpha: 0,
    paper: "#fbf7f0",
    paperRule: "#dcd0be",
    paperAccent: "#94472a", // 6.2:1 di kertas
  },
  {
    id: "dusk",
    no: "02",
    name: "Lampu dinyalakan",
    clock: "17.30",
    at: 0.5,
    // permukaan #F3DFC4 · permukaan-2 #E8CDA6 · garis #D3B58E
    surface: "#f3dfc4",
    surface2: "#e8cda6",
    rule: "#d3b58e",
    // teks utama #0E2A25 → 11.7:1 di permukaan · 10.0:1 di permukaan-2
    text: "#0e2a25",
    // teks kecil #5C4A38 → 6.5:1 di permukaan · 5.5:1 di permukaan-2
    muted: "#5c4a38",
    // aksen #9C421D → 5.0:1 di permukaan
    accent: "#9c421d",
    glow: "#ffc98a",
    glowX: 72,
    glowY: 14,
    glowAlpha: 0.95,
    lamp: "#e8ad6c",
    lampAlpha: 1,
    // kertas panel #FFF6E8 → ink 13.0:1 · teks kecil #4A6560 5.9:1
    paper: "#fff6e8",
    paperRule: "#d3b58e",
    paperAccent: "#9c421d", // 6.1:1 di kertas
  },
  {
    id: "night",
    no: "03",
    name: "Malam",
    clock: "23.00",
    at: 1,
    // permukaan #07211F · permukaan-2 #0D2B28 · garis #23423C
    surface: "#07211f",
    surface2: "#0d2b28",
    rule: "#23423c",
    // teks utama #ECE4DB → 13.4:1 di permukaan · 12.0:1 di permukaan-2
    text: "#ece4db",
    // teks kecil #B3ADA1 → 7.5:1 di permukaan · 6.8:1 di permukaan-2
    muted: "#b3ada1",
    // aksen lampu #E9B378 → 9.0:1
    accent: "#e9b378",
    glow: "#e9b378",
    glowX: 50,
    glowY: 0,
    glowAlpha: 0.36,
    lamp: "#e9b378",
    lampAlpha: 1,
    // kertas panel menu tetap paper + ink yang sama → menu stabil 13:1
    paper: "#fbf7f0",
    paperRule: "#dcd0be",
    paperAccent: "#94472a",
  },
];

/** Titik tiap fase di busur. Dipakai untuk bobot lapisan, bukan dipaku di komponen. */
export const ARC_BOUNDS: Record<PhaseId, number> = {
  day: lightPhases[0].at,
  dusk: lightPhases[1].at,
  night: lightPhases[2].at,
};

/**
 * Sejauh mana busur ditempuh di halaman ini.
 *
 * Halaman memuat seluruh busur: Pintu (siang) → Lampu dinyalakan (senja) →
 * Malam. Karena itu perjalanan berakhir di ARC_BOUNDS.night (1.0).
 *
 * Sejak busur disusun tiga ruas (lihat `hitungBusur` di DayArc), seksi malam
 * bukan lagi tempat busur berakhir — ia jadi jangkar tengah: malam mulai
 * masuk layar saat progress 0.64, penuh di 88% scroll, lalu bertahan. Jangkar
 * lainnya adalah seksi senja: busur mencapai 0.5 tepat saat seksi "Lampu
 * dinyalakan" selesai mengisi layar.
 * Kalau seksi malam dihapus dari halaman, turunkan nilai ini kembali ke
 * ARC_BOUNDS.dusk supaya busur tidak berhenti di tengah fase gelap.
 */
export const ARC_REACH: number = ARC_BOUNDS.night;

/**
 * Jembatan warna di ruas senja → malam.
 *
 * Ruas ini tidak boleh ditempuh langsung. Lerp lurus (baik di sRGB maupun di
 * OKLab) dari krem #f3dfc4 ke hijau-gelap #07211f berjalan tepat lewat titik
 * chroma-rendah: pada progress 0.55–0.70 permukaannya jadi abu-khaki
 * (#cdc1aa → #959382, chroma 0.034 → 0.025). Mata tidak membacanya sebagai
 * "satu cahaya yang menggelap", melainkan sebagai ganti palet: krem-coklat
 * tiba-tiba hijau-kelabu.
 *
 * Karena itu ruas ini ditempuh dua langkah lewat satu warna hangat di
 * tengahnya: warna aksen senja sendiri (#9c421d, hue 41°, chroma 0.130) pada
 * 66% ruas. Sampai titik itu hue permukaan tetap di keluarga jingga
 * (75° → 42°) sambil chromanya naik, lalu hue berputar ke hijau hanya setelah
 * permukaan lewat L* 40 — perputaran yang tidak terbaca karena sudah gelap.
 *
 * Hasil pada 55–90% busur: chroma 0.05–0.12 (sebelumnya 0.017–0.021) dan
 * kecerahan hampir sama dengan jalur lama (selisih L* rata-rata 0.8), jadi
 * kecepatan halaman menggelap tidak berubah — hanya warnanya.
 */
export const ARC_BRIDGE: Record<string, { color: string; at: number }> = {
  "dusk|night": { color: "#9c421d", at: 0.66 },
};

/** Urutan lapisan latar dari yang paling atas (paling terang) ke bawah. */
export const LAYER_ORDER: PhaseId[] = [...lightPhases]
  .sort((a, b) => a.at - b.at)
  .map((p) => p.id);

/* ------------------------------------------------------------------ warna */

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function srgbToLinear(c: number) {
  const v = c / 255;
  return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
}

function linearToSrgb(c: number) {
  const v = c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
  return v * 255;
}

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  return [
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16),
  ];
}

function rgbToHex(rgb: number[]) {
  const to = (v: number) =>
    Math.round(Math.min(255, Math.max(0, v)))
      .toString(16)
      .padStart(2, "0");
  return `#${to(rgb[0])}${to(rgb[1])}${to(rgb[2])}`;
}

/** sRGB → OKLab. Dipakai supaya lerp warna tidak jatuh keruh seperti di sRGB. */
export function toOklab(hex: string): [number, number, number] {
  const [r, g, b] = hexToRgb(hex).map((v) => srgbToLinear(v));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

/** OKLab → sRGB hex. */
export function fromOklab(lab: [number, number, number]) {
  const [L, A, B] = lab;
  const l = Math.pow(L + 0.3963377774 * A + 0.2158037573 * B, 3);
  const m = Math.pow(L - 0.1055613458 * A - 0.0638541728 * B, 3);
  const s = Math.pow(L - 0.0894841775 * A - 1.291485548 * B, 3);
  return rgbToHex([
    linearToSrgb(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    linearToSrgb(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    linearToSrgb(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s),
  ]);
}

/** Campur dua warna di OKLab. */
export function mixOklab(a: string, b: string, t: number) {
  const A = toOklab(a);
  const B = toOklab(b);
  const k = clamp01(t);
  return fromOklab([
    A[0] + (B[0] - A[0]) * k,
    A[1] + (B[1] - A[1]) * k,
    A[2] + (B[2] - A[2]) * k,
  ]);
}

/** Campur dua warna di sRGB. Dipakai untuk permukaan hasil komposit lapisan. */
export function mixSrgb(a: string, b: string, t: number) {
  const A = hexToRgb(a);
  const B = hexToRgb(b);
  const k = clamp01(t);
  return rgbToHex([0, 1, 2].map((i) => A[i] + (B[i] - A[i]) * k));
}

/* ---------------------------------------------------------------- busur */

export type ArcWeights = Record<PhaseId, number>;
export type ArcLayers = Record<PhaseId, number>;

/**
 * Bobot tiap fase pada satu titik busur. Fase yang berjauhan bobotnya nol,
 * jadi menambah fase keempat cukup dengan menambah entri di `lightPhases`.
 */
export function arcWeights(progress: number): ArcWeights {
  const p = clamp01(progress) * ARC_BOUNDS.night;
  const w = {} as ArcWeights;
  let total = 0;
  for (let i = 0; i < lightPhases.length; i++) {
    const here = lightPhases[i].at;
    const prev = i > 0 ? lightPhases[i - 1].at : here;
    const next = i < lightPhases.length - 1 ? lightPhases[i + 1].at : here;
    const spanPrev = here - prev || 1;
    const spanNext = next - here || 1;
    const value =
      p <= here
        ? clamp01(1 - (here - p) / spanPrev)
        : clamp01(1 - (p - here) / spanNext);
    w[lightPhases[i].id] = value;
    total += value;
  }
  if (total > 0) {
    for (const id of LAYER_ORDER) w[id] = w[id] / total;
  }
  return w;
}

/**
 * Opacity tiap lapisan latar.
 *
 * Lapisan disusun dari paling terang di atas ke paling gelap di bawah, dan
 * hanya opacity-nya yang bergerak. Opacity lapisan bawah dihitung dari sisa
 * bobot yang belum ditutup lapisan atasnya, supaya warna akhirnya persis
 * campuran bobot tiap fase (bukan campuran yang makin keruh karena bertumpuk
 * dua kali).
 */
export function arcLayerOpacity(weights: ArcWeights): ArcLayers {
  const out = {} as ArcLayers;
  let covered = 0;
  for (const id of LAYER_ORDER) {
    const rest = 1 - covered;
    out[id] =
      weights[id] <= 1e-6 ? 0 : rest <= 1e-6 ? 1 : clamp01(weights[id] / rest);
    covered += weights[id];
  }
  return out;
}

export type ArcSample = {
  progress: number;
  weights: ArcWeights;
  layers: ArcLayers;
  /** permukaan yang benar-benar terlihat (hasil komposit tiga lapisan) */
  surface: string;
  surface2: string;
  /** warna tunggal: diinterpolasi di OKLab supaya tidak keruh */
  text: string;
  muted: string;
  accent: string;
  rule: string;
  paper: string;
  paperRule: string;
  paperAccent: string;
  glow: string;
  glowX: number;
  glowY: number;
  glowAlpha: number;
  /** seberapa nyala lampu dalam, 0 → 1. Dipakai seksi "Lampu dinyalakan". */
  lamp: number;
};

/** Dua fase yang sedang bercampur + posisi relatif (0..1) di antara keduanya. */
function pasanganArc(progress: number) {
  const w = arcWeights(progress);
  // hanya dua fase bertetangga yang bisa punya bobot sekaligus
  const active = lightPhases.filter((p) => w[p.id] > 1e-6);
  if (active.length === 0) return { a: lightPhases[0], b: lightPhases[0], t: 0 };
  if (active.length === 1) return { a: active[0], b: active[0], t: 0 };
  const [a, b] = active;
  return { a, b, t: w[b.id] / (w[a.id] + w[b.id]) };
}

function mixPhaseField(
  field: keyof LightPhase,
  progress: number,
  mode: "oklab" | "srgb",
) {
  const { a, b, t } = pasanganArc(progress);
  if (a === b) return String(a[field]);
  const mix = mode === "oklab" ? mixOklab : mixSrgb;
  return mix(String(a[field]), String(b[field]), t);
}

/**
 * Warna permukaan terlihat pada satu titik busur.
 *
 * Ruas yang punya jembatan (lihat ARC_BRIDGE) ditempuh lewat warna itu,
 * ruas lain tetap lerp biasa. Dipakai `sampleArc` sebagai `surface`, dan
 * itulah satu-satunya warna bidang halaman: lapisan atmosfer di DayArc
 * tinggal membawa pendar, bukan lagi warna fase (lihat komentar .arc__layer
 * di app/globals.css).
 */
function mixSurface(progress: number) {
  const { a, b, t } = pasanganArc(progress);
  if (a === b) return a.surface;
  const jembatan = ARC_BRIDGE[`${a.id}|${b.id}`];
  if (!jembatan) return mixSrgb(a.surface, b.surface, t);
  return t <= jembatan.at
    ? mixOklab(a.surface, jembatan.color, t / jembatan.at)
    : mixOklab(jembatan.color, b.surface, (t - jembatan.at) / (1 - jembatan.at));
}

function lerpField(field: keyof LightPhase, progress: number) {
  const { a, b, t } = pasanganArc(progress);
  if (a === b) return Number(a[field]);
  return Number(a[field]) + (Number(b[field]) - Number(a[field])) * clamp01(t);
}

/**
 * Satu titik busur → semua nilai yang dibutuhkan halaman.
 *
 * Permukaan boleh bergerak, teks tidak: itulah sebabnya warna teks dan kertas
 * dihitung di sini (satu warna, diinterpolasi OKLab), sementara permukaan
 * datang dari tiga lapisan tetap yang hanya dianimasikan opacity-nya.
 */
export function sampleArc(progress: number): ArcSample {
  const p = clamp01(progress);
  const w = arcWeights(p);
  return {
    progress: p,
    weights: w,
    layers: arcLayerOpacity(w),
    surface: mixSurface(p),
    surface2: mixPhaseField("surface2", p, "srgb"),
    text: mixPhaseField("text", p, "oklab"),
    muted: mixPhaseField("muted", p, "oklab"),
    accent: mixPhaseField("accent", p, "oklab"),
    rule: mixPhaseField("rule", p, "oklab"),
    paper: mixPhaseField("paper", p, "srgb"),
    paperRule: mixPhaseField("paperRule", p, "oklab"),
    paperAccent: mixPhaseField("paperAccent", p, "oklab"),
    glow: mixPhaseField("glow", p, "oklab"),
    glowX: lerpField("glowX", p),
    glowY: lerpField("glowY", p),
    glowAlpha: lerpField("glowAlpha", p),
    lamp: lerpField("lampAlpha", p),
  };
}

/**
 * Kontras WCAG 2.1 — dipakai di skrip verifikasi dan untuk dokumentasi.
 * Ada di sini supaya angka di laporan bisa diperiksa ulang dari kode yang sama.
 */
export function contrastRatio(a: string, b: string) {
  const lum = (hex: string) =>
    hexToRgb(hex)
      .map((v) => srgbToLinear(v))
      .reduce((acc, v, i) => acc + v * [0.2126, 0.7152, 0.0722][i], 0);
  const la = lum(a);
  const lb = lum(b);
  const hi = Math.max(la, lb);
  const lo = Math.min(la, lb);
  return (hi + 0.05) / (lo + 0.05);
}
