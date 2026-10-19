import type { CSSProperties } from "react";
import { DIAL, FASE, arcPath, pt } from "./arc";

/**
 * Dial besar di hero — busur 10.00 → 01.00 sebagai benda, bukan latar.
 *
 * Yang bisa bergerak cuma tiga hal, semuanya dari satu nilai `--ins-p`:
 * isi busur (stroke-dashoffset), sudut jarum (`--ins-needle`), dan nyala
 * tick/penanda fase (opacity dari selisih `--ins-p` dengan `--u` tiap
 * elemen). Tidak ada animasi kedua yang berjalan sendiri di sini, dan
 * tidak ada warna yang di-transition.
 *
 * Seluruh geometri dihitung sekali di server. Tanpa JavaScript dial tetap
 * utuh: busur kosong di posisi 10.00 (nilai awal `--ins-p`), dan angka jam
 * yang tercetak di server adalah "10:00".
 *
 * aria-hidden: dial ini dekoratif bagi pembaca layar. Angka jam yang sama
 * ditulis ulang sebagai teks biasa di baris bacaan hero (lihat page.tsx).
 */
export default function Dial() {
  // 31 tick, satu per setengah jam. Tick jam penuh (i genap) lebih panjang.
  const ticks = Array.from({ length: 31 }, (_, i) => {
    const u = i / 30;
    const major = i % 2 === 0;
    const luar = pt(u, DIAL.r);
    const dalam = pt(u, DIAL.r - (major ? 30 : 16));
    return { u, major, luar, dalam };
  });

  // Angka jam tiap dua jam; ujung kanan (01) tetap diberi angka.
  const angka = [
    { u: 0, teks: "10" },
    { u: 2 / 15, teks: "12" },
    { u: 4 / 15, teks: "14" },
    { u: 6 / 15, teks: "16" },
    { u: 8 / 15, teks: "18" },
    { u: 10 / 15, teks: "20" },
    { u: 12 / 15, teks: "22" },
    { u: 14 / 15, teks: "00" },
    { u: 1, teks: "01" },
  ];

  return (
    <svg
      className="ins-dial"
      viewBox={DIAL.viewBox}
      preserveAspectRatio="xMidYMid meet"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        {/* Isi busur: cahaya siang di ujung kiri, lampu malam di ujung kanan. */}
        <linearGradient id="ins-dial-isi" x1="90" y1="470" x2="910" y2="300" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#ffe9c9" />
          <stop offset="0.5" stopColor="#ffc98a" />
          <stop offset="1" stopColor="#e9b378" />
        </linearGradient>
        <radialGradient id="ins-dial-orb">
          <stop offset="0" stopColor="#fff4e2" />
          <stop offset="0.45" stopColor="#ffc98a" stopOpacity="0.85" />
          <stop offset="1" stopColor="#e9b378" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* ---- ornamen dalam: dua garis pengukur, sangat samar ---- */}
      <path className="ins-dial__inner" d={arcPath(0.02, 0.98, 310)} />
      <path className="ins-dial__inner" d={arcPath(0.06, 0.94, 250)} />
      <line className="ins-dial__chord" x1="90" y1="500" x2="910" y2="500" />

      {/* ---- jalur busur ---- */}
      <path className="ins-dial__base" d={arcPath(0, 1, DIAL.r)} pathLength={1} />
      <path className="ins-dial__halo" d={arcPath(0, 1, DIAL.r)} pathLength={1} />
      <path className="ins-dial__isi" d={arcPath(0, 1, DIAL.r)} pathLength={1} />

      {/* ---- tick ---- */}
      <g className="ins-dial__ticks">
        {ticks.map((t) => (
          <line
            key={t.u}
            className={
              t.major ? "ins-dial__tick ins-dial__tick--major" : "ins-dial__tick"
            }
            x1={t.luar.x}
            y1={t.luar.y}
            x2={t.dalam.x}
            y2={t.dalam.y}
            style={{ "--u": t.u } as CSSProperties}
          />
        ))}
      </g>

      {/* ---- angka jam (disembunyikan di layar sempit) ---- */}
      <g className="ins-dial__angka">
        {angka.map((a) => {
          const p = pt(a.u, DIAL.r + 32);
          return (
            <text
              key={a.teks}
              className="ins-dial__angka-teks"
              x={p.x}
              y={p.y}
              style={{ "--u": a.u } as CSSProperties}
            >
              {a.teks}
            </text>
          );
        })}
      </g>

      {/* ---- penanda fase: takik di busur, menyala saat jarum melewatinya ---- */}
      <g className="ins-dial__penanda">
        {FASE.map((f) => {
          const tengah = pt(f.u, DIAL.r);
          const luar = pt(f.u, DIAL.r + 16);
          const dalam = pt(f.u, DIAL.r - 16);
          return (
            <g
              key={f.nama}
              className="ins-dial__mark"
              style={{ "--u": f.u } as CSSProperties}
            >
              <line
                className="ins-dial__mark-line"
                x1={dalam.x}
                y1={dalam.y}
                x2={luar.x}
                y2={luar.y}
              />
              <circle className="ins-dial__mark-halo" cx={tengah.x} cy={tengah.y} r={22} />
              <circle className="ins-dial__mark-ring" cx={tengah.x} cy={tengah.y} r={9} />
              <circle className="ins-dial__mark-core" cx={tengah.x} cy={tengah.y} r={3.5} />
            </g>
          );
        })}
      </g>

      {/* ---- angka jam besar + nama fase, tinggal di rongga busur ---- */}
      <text className="ins-dial__jam" id="ins-clock" x={DIAL.cx} y={392}>
        10:00
      </text>
      <line className="ins-dial__jam-rule" x1={430} y1={424} x2={570} y2={424} />
      <text className="ins-dial__fase" id="ins-fase" x={DIAL.cx} y={470}>
        Siang
      </text>

      {/* ---- jarum: berputar dari ujung kiri ke ujung kanan ---- */}
      <g className="ins-dial__jarum">
        <line className="ins-dial__ekor" x1={DIAL.cx} y1={DIAL.cy + 54} x2={DIAL.cx} y2={DIAL.cy - 6} />
        <line className="ins-dial__batang" x1={DIAL.cx} y1={DIAL.cy - 26} x2={DIAL.cx} y2={DIAL.cy - DIAL.r + 12} />
        <circle className="ins-dial__orb-halo" cx={DIAL.cx} cy={DIAL.cy - DIAL.r + 2} r={34} />
        <circle className="ins-dial__orb" cx={DIAL.cx} cy={DIAL.cy - DIAL.r + 2} r={11} />
      </g>

      {/* ---- poros ---- */}
      <circle className="ins-dial__poros" cx={DIAL.cx} cy={DIAL.cy} r={11} />
      <circle className="ins-dial__poros-pin" cx={DIAL.cx} cy={DIAL.cy} r={3} />
    </svg>
  );
}

/**
 * Busur mini di seksi 01: jam buka digambar sebagai satu busur utuh, dengan
 * ruas 17.30 → 01.00 (senja dan malam) dicetak lebih terang karena di situ
 * lampu sudah menyala. Statis — tidak ikut bergerak bersama scroll, karena
 * yang dibicarakannya jadwal, bukan posisi pembaca.
 */
export function HoursArc() {
  return (
    <svg
      className="ins-arc-kecil"
      viewBox="0 0 400 250"
      preserveAspectRatio="xMidYMid meet"
      aria-hidden="true"
      focusable="false"
    >
      <path className="ins-arc-kecil__base" d={arcPath(0, 1, 160, 200, 200)} />
      <path className="ins-arc-kecil__isi" d={arcPath(0.5, 1, 160, 200, 200)} />
      {[0, 0.5, 0.8, 1].map((u) => {
        const a = pt(u, 160, 200, 200);
        const b = pt(u, 148, 200, 200);
        return (
          <line
            key={u}
            className="ins-arc-kecil__tick"
            x1={a.x}
            y1={a.y}
            x2={b.x}
            y2={b.y}
          />
        );
      })}
      <circle className="ins-arc-kecil__poros" cx={200} cy={200} r={5} />
      <text className="ins-arc-kecil__label" x={40} y={232}>
        10.00
      </text>
      <text className="ins-arc-kecil__label" x={200} y={28} textAnchor="middle">
        17.30
      </text>
      <text className="ins-arc-kecil__label" x={360} y={232} textAnchor="end">
        01.00
      </text>
      <text className="ins-arc-kecil__tanda" x={200} y={176} textAnchor="middle">
        lampu nyala
      </text>
    </svg>
  );
}
