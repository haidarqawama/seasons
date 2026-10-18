import type { ReactNode } from "react";

/**
 * Ornamen bahasa visual Seasons: piksel, garis rambut, dither, scanline.
 * Semua murni dekoratif (aria-hidden) kecuali disebut lain.
 */

/* ---------- sprite glitch: tiga balok piksel yang ditempel di foto ---------- */
export function GlitchSprite({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      aria-hidden="true"
      focusable="false"
      className={`flicker pointer-events-none ${className}`}
    >
      <rect x="5" y="0" width="11" height="6" className="fill-ink" />
      <rect x="0" y="6" width="9" height="6" className="fill-paper" />
      <rect x="9" y="6" width="7" height="10" className="fill-terra" />
    </svg>
  );
}

/* ---------- riak kopi: elips konsentris bergaris tangan ---------- */

function ripplePath(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  wobble: number,
  seed: number,
) {
  const steps = 48;
  let d = "";
  for (let i = 0; i < steps; i += 1) {
    const a = (i / steps) * Math.PI * 2;
    const w =
      1 +
      wobble *
        (0.62 * Math.sin(a * 3 + seed) + 0.38 * Math.sin(a * 5 + seed * 2.1));
    const x = cx + Math.cos(a) * rx * w;
    const y = cy + Math.sin(a) * ry * w;
    d += `${i === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)} `;
  }
  return `${d}Z`;
}

export function ConcentricRings({ className = "" }: { className?: string }) {
  const rings = [
    { rx: 158, ry: 122, seed: 0.4 },
    { rx: 252, ry: 196, seed: 1.7 },
    { rx: 356, ry: 274, seed: 2.9 },
    { rx: 468, ry: 356, seed: 4.3 },
  ];

  return (
    <svg
      viewBox="0 0 1000 720"
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
      className={className}
      fill="none"
    >
      {rings.map((ring) => (
        <path
          key={ring.seed}
          d={ripplePath(500, 360, ring.rx, ring.ry, 0.035, ring.seed)}
          stroke="currentColor"
          strokeWidth="1"
          vectorEffect="non-scaling-stroke"
        />
      ))}
    </svg>
  );
}

/* ---------- tekstur piksel bertingkat (footer) ---------- */

const RIDGE = [
  6, 11, 15, 9, 18, 13, 7, 12, 19, 14, 8, 16, 21, 15, 10, 6, 13, 18, 12, 7,
  11, 17, 13, 5,
];

export function PixelRidge({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 120 24"
      preserveAspectRatio="none"
      shapeRendering="crispEdges"
      aria-hidden="true"
      focusable="false"
      className={className}
      fill="currentColor"
    >
      {RIDGE.map((h, i) => (
        <rect key={`b-${i}`} x={i * 5} y={24 - h} width="4" height={h} />
      ))}
      {RIDGE.map((h, i) => (
        <rect
          key={`f-${i}`}
          x={i * 5 + 2}
          y={24 - h - Math.round(h / 2)}
          width="3"
          height={Math.round(h / 2)}
          opacity="0.45"
        />
      ))}
    </svg>
  );
}

/* ---------- label mono dalam kotak garis rambut (gaya kartu proses) ---------- */
export function LabelBox({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={`label inline-block border border-current px-3 py-1.5 leading-none ${className}`}
    >
      {children}
    </span>
  );
}

/* ---------- peta piksel: blok kota ter-dither + rute bertingkat ---------- */
/* viewBox 720×540 dipilih agar 1 unit ≈ 1 px saat ditampilkan, sehingga
   jalan tetap 1 px dan titik dither tidak ikut membesar. */

const CITY_BLOCKS: Array<[number, number, number, number]> = [
  [36, 36, 108, 78],
  [180, 24, 78, 102],
  [312, 42, 126, 60],
  [492, 30, 102, 90],
  [42, 180, 72, 120],
  [162, 204, 114, 84],
  [324, 192, 66, 108],
  [438, 174, 126, 120],
  [60, 372, 126, 96],
  [240, 360, 90, 108],
  [384, 348, 108, 84],
  [534, 360, 78, 120],
  [624, 180, 72, 132],
];

const ROADS = [
  "M0 150h720",
  "M0 312h720",
  "M0 480h720",
  "M150 0v540",
  "M294 0v540",
  "M426 0v540",
  "M522 0v540",
];

export function PixelMapArt({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 720 540"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <defs>
        <pattern
          id="seasons-dither"
          width="4"
          height="4"
          patternUnits="userSpaceOnUse"
        >
          <rect width="1" height="1" className="fill-current" />
          <rect x="2" y="2" width="1" height="1" className="fill-current" />
        </pattern>
      </defs>

      {/* jalan: garis rambut tipis di bawah blok */}
      <g
        className="text-current"
        stroke="currentColor"
        strokeWidth="1"
        vectorEffect="non-scaling-stroke"
        opacity="0.28"
      >
        {ROADS.map((d) => (
          <path key={d} d={d} />
        ))}
      </g>

      {/* blok kota */}
      <g className="text-current" opacity="0.3">
        {CITY_BLOCKS.map(([x, y, w, h]) => (
          <rect
            key={`${x}-${y}`}
            x={x}
            y={y}
            width={w}
            height={h}
            fill="url(#seasons-dither)"
          />
        ))}
      </g>

      {/* rute terracotta, hanya segmen lurus — sengaja terlihat "piksel" */}
      <path
        d="M0 480h150v-168h282v-162h144"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        vectorEffect="non-scaling-stroke"
        className="text-terra"
      />
      <rect x="570" y="144" width="12" height="12" className="fill-terra" />
      <rect x="574" y="148" width="4" height="4" className="fill-paper" />
    </svg>
  );
}
