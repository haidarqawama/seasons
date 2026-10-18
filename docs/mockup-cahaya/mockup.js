/* =========================================================
   ARAH SEASONS — jalur cahaya 10.00 → 01.00
   Satu variabel (t) menggerakkan permukaan, teks, aksen, dan pendar.
   Semua pergeseran lewat warna — tidak ada ganti gambar, tidak ada
   preloader, tidak ada kedipan opacity.
   ========================================================= */

/* ---------- warna: sRGB <-> OKLab supaya lerp tidak keruh ---------- */

const srgbToLinear = (c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
const linearToSrgb = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055);

function hexToRgb(hex) {
  const h = hex.replace("#", "");
  return [
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16),
  ];
}

function rgbToHex([r, g, b]) {
  const to = (v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, "0");
  return "#" + to(r) + to(g) + to(b);
}

function toOklab([r, g, b]) {
  const R = srgbToLinear(r / 255), G = srgbToLinear(g / 255), B = srgbToLinear(b / 255);
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  return [
    0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s,
  ];
}

function fromOklab([L, A, B]) {
  const l = Math.pow(L + 0.3963377774 * A + 0.2158037573 * B, 3);
  const m = Math.pow(L - 0.1055613458 * A - 0.0638541728 * B, 3);
  const s = Math.pow(L - 0.0894841775 * A - 1.2914855480 * B, 3);
  const R = 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
  const G = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
  const Bl = -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s;
  return [R, G, Bl].map((c) => linearToSrgb(c) * 255);
}

const toLab = (hex) => toOklab(hexToRgb(hex));
const lerp = (a, b, t) => a + (b - a) * t;

function mixLab(hexA, hexB, t) {
  const A = toLab(hexA), B = toLab(hexB);
  return rgbToHex(fromOklab([lerp(A[0], B[0], t), lerp(A[1], B[1], t), lerp(A[2], B[2], t)]));
}

/* ---------- kontras WCAG dari nilai sRGB ---------- */

function relLum(hex) {
  const [r, g, b] = hexToRgb(hex).map((v) => srgbToLinear(v / 255));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(hexA, hexB) {
  const a = relLum(hexA), b = relLum(hexB);
  const hi = Math.max(a, b), lo = Math.min(a, b);
  return (hi + 0.05) / (lo + 0.05);
}

/* ---------- stop palet sepanjang jalur ---------- */
/* t = 0 → 10.00 · t = 1 → 01.00 (15 jam) */

const STOPS = [
  { t: 0.00, surf: "#fbf7f0", panel: "#f1e7da", glow: "#ffe9c9", gx: 14, gy: 4,  ga: 0.85, board: "#efe6da" },
  { t: 0.30, surf: "#f7eddd", panel: "#f7eedf", glow: "#ffe3b6", gx: 34, gy: 8,  ga: 0.90, board: "#f0e7d6" },
  { t: 0.50, surf: "#f3dfc4", panel: "#fff6e8", glow: "#ffc98a", gx: 72, gy: 14, ga: 0.95, board: "#eddfc7" },
  { t: 0.57, surf: "#926e4f", panel: "#fdf6ea", glow: "#e8ad6c", gx: 62, gy: 18, ga: 0.60, board: "#e5d2b1" },
  { t: 0.62, surf: "#7a5a42", panel: "#fcf5ea", glow: "#e0a868", gx: 58, gy: 20, ga: 0.52, board: "#e3cfac" },
  { t: 0.80, surf: "#10261f", panel: "#fbf7f0", glow: "#e9b378", gx: 50, gy: 2,  ga: 0.42, board: "#dcc7a2" },
  { t: 1.00, surf: "#07211f", panel: "#fbf7f0", glow: "#e9b378", gx: 50, gy: 0,  ga: 0.36, board: "#d6bb94" },
];

/* pergeseran teks telanjang (label langsung di permukaan, tanpa panel):
   dikunci pada satu jendela sempit di sekitar lampu mulai menyala.
   t < 0.52 → teks ink · t > 0.68 → teks cream */
const BARE_IN = 0.48, BARE_OUT = 0.60;

function bareAt(t) {
  if (t <= BARE_IN) return "#023232";
  if (t >= BARE_OUT) return "#ece4db";
  return mixLab("#023232", "#ece4db", (t - BARE_IN) / (BARE_OUT - BARE_IN));
}

function sample(t) {
  let i = 0;
  while (i < STOPS.length - 2 && t > STOPS[i + 1].t) i++;
  const a = STOPS[i], b = STOPS[i + 1];
  const span = Math.max(0.0001, b.t - a.t);
  const k = Math.min(1, Math.max(0, (t - a.t) / span));

  return {
    surf: mixLab(a.surf, b.surf, k),
    panel: mixLab(a.panel, b.panel, k),
    bare: bareAt(t),
    glow: mixLab(a.glow, b.glow, k),
    gx: lerp(a.gx, b.gx, k),
    gy: lerp(a.gy, b.gy, k),
    ga: lerp(a.ga, b.ga, k),
    board: mixLab(a.board, b.board, k),
  };
}

/* ---------- terapkan ke halaman ---------- */

const root = document.documentElement;
const rail = document.getElementById("rail");
const marker = document.getElementById("railMarker");
const nowTime = document.getElementById("nowTime");
const ratioPanelEl = document.getElementById("ratioPanel");
const ratioTitleEl = document.getElementById("ratioTitle");
const ratioBareEl = document.getElementById("ratioBare");
const bareFlagEl = document.getElementById("bareFlag");
const zoneNoteEl = document.getElementById("zoneNote");

const PAD = (n) => String(n).padStart(2, "0");

function label(t) {
  const totalMin = 600 + t * 900;           // 10.00 → 25.00 (= 01.00)
  const h = Math.floor(totalMin / 60) % 24;
  const m = Math.round(totalMin % 60);
  return PAD(h) + "." + PAD(m === 60 ? 59 : m);
}

function render(t) {
  const c = sample(t);

  root.style.setProperty("--pv-surf", c.surf);
  root.style.setProperty("--pv-panel", c.panel);
  root.style.setProperty("--pv-bare", c.bare);
  root.style.setProperty("--pv-glow", c.glow);
  root.style.setProperty("--pv-glow-x", c.gx + "%");
  root.style.setProperty("--pv-glow-y", c.gy + "%");
  root.style.setProperty("--pv-glow-a", c.ga.toFixed(2));

  root.style.setProperty("--board", c.board);
  root.style.setProperty("--board-glow", c.glow);
  root.style.setProperty("--board-glow-x", (c.gx * 0.8 + 6) + "%");
  root.style.setProperty("--board-glow-y", (c.gy * 0.6 + 2) + "%");

  marker.style.left = (t * 100).toFixed(2) + "%";
  nowTime.textContent = label(t);

  if (ratioPanelEl) ratioPanelEl.textContent = contrast("#4a6560", c.panel).toFixed(1) + " : 1";
  if (ratioTitleEl) ratioTitleEl.textContent = contrast("#023232", c.panel).toFixed(1) + " : 1";

  const bareRatio = contrast(c.bare, c.surf);
  if (ratioBareEl) ratioBareEl.textContent = bareRatio.toFixed(1) + " : 1";
  if (bareFlagEl) bareFlagEl.textContent = bareRatio >= 4.5 ? "aman" : "di bawah 4.5 → pakai panel";
}

rail.addEventListener("input", (e) => render(Number(e.target.value) / 100));

/* ---------- kartu palet tiga fase ---------- */

const PHASES = [
  { no: "01", name: "Pintu", time: "10.00", surf: "#fbf7f0", panel: "#f1e7da", surf2: "#ece4db", text: "#023232", muted: "#4a6560", accent: "#94472a" },
  { no: "02", name: "Lampu dinyalakan", time: "17.30", surf: "#f3dfc4", panel: "#fff6e8", surf2: "#e8cda6", text: "#0e2a25", muted: "#5c4a38", accent: "#9c421d" },
  { no: "03", name: "Malam", time: "23.00", surf: "#07211f", panel: "#fbf7f0", surf2: "#0d2b28", text: "#ece4db", muted: "#b3ada1", accent: "#e9b378" },
];

const swatchRow = document.getElementById("swatchRow");

swatchRow.innerHTML = PHASES.map((p) => `
    <div class="swatch">
      <div class="chip" style="background:${p.surf}"></div>
      <dl>
        <dt>${p.no} ${p.name} · ${p.time}</dt>
        <dd>judul di permukaan <strong>${contrast(p.text, p.surf).toFixed(1)}:1</strong></dd>
        <dd>kecil di permukaan <strong>${contrast(p.muted, p.surf).toFixed(1)}:1</strong></dd>
        <dd>kecil di panel kertas <strong>${contrast("#4a6560", p.panel).toFixed(1)}:1</strong></dd>
      </dl>
    </div>`).join("");

/* ---------- zona di mana label telanjang jatuh di bawah 4.5 ---------- */

const weak = [];
for (let t = 0; t <= 1.0001; t += 0.002) {
  const c = sample(t);
  if (contrast(c.bare, c.surf) < 4.5) weak.push(t);
}

if (zoneNoteEl) {
  if (weak.length === 0) {
    zoneNoteEl.textContent = " Sepanjang jalur tidak ada titik yang turun di bawah 4.5:1.";
  } else {
    zoneNoteEl.textContent = ` Catatan jujur: label yang menempel langsung pada permukaan (tanpa panel) turun di bawah 4.5:1 pada ${label(weak[0])}–${label(weak[weak.length - 1])}. Karena itu label halaman selalu punya alas.`;
  }
}

/* ---------- render awal + reveal ---------- */

render(0);
requestAnimationFrame(() => document.body.classList.add("is-ready"));
