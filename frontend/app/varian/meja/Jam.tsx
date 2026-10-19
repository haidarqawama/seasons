/**
 * Jam dinding varian "Meja".
 *
 * Jarumnya tidak digerakkan JavaScript: keduanya berputar lewat CSS
 * `transform: rotate(calc(var(--meja-prog) * …deg))`, jadi satu nilai
 * gulir yang sama juga memutar jam. Poros rotasi dipasang di tengah
 * viewBox lewat `transform-box: view-box`.
 *
 * Posisi jarum pada ujung busur:
 *   progress 0 → 10.00  (jarum pendek 300°, jarum panjang 0°)
 *   progress 1 → 01.00  (jarum pendek 30°, jarum panjang 0°)
 * Lima belas jam berarti jarum panjang menempuh 15 putaran penuh,
 * karena itu putarannya 5400deg, bukan 360deg.
 */
export default function Jam() {
  const tik = Array.from({ length: 60 }, (_, i) => i);
  const angka: Array<{ teks: string; x: number; y: number }> = [
    { teks: "12", x: 120, y: 62 },
    { teks: "3", x: 178, y: 125.5 },
    { teks: "6", x: 120, y: 186 },
    { teks: "9", x: 62, y: 125.5 },
  ];

  return (
    <div className="m2-jam">
      <span className="m2-jam__paku" aria-hidden="true" />
      <svg viewBox="0 0 240 240" role="img" aria-label="Jam dinding yang jarumnya mengikuti gulir">
        <defs>
          <linearGradient id="m2-jam-kulit" x1="0" y1="0" x2="0.4" y2="1">
            <stop offset="0%" stopColor="#9c8a63" />
            <stop offset="52%" stopColor="#6f6046" />
            <stop offset="100%" stopColor="#3d3427" />
          </linearGradient>
        </defs>

        <circle className="m2-jam__lingkar" cx="120" cy="120" r="112" />
        <circle className="m2-jam__wajah" cx="120" cy="120" r="97" />
        <circle className="m2-jam__cincin" cx="120" cy="120" r="88" />

        <g aria-hidden="true">
          {tik.map((i) => {
            const besar = i % 5 === 0;
            return (
              <line
                key={i}
                x1="120"
                y1={besar ? 30 : 33}
                x2="120"
                y2={besar ? 42 : 37}
                stroke={besar ? "#16261f" : "#8c8f84"}
                strokeWidth={besar ? 2.4 : 1}
                strokeLinecap="round"
                transform={`rotate(${i * 6} 120 120)`}
              />
            );
          })}
        </g>

        {angka.map((a) => (
          <text key={a.teks} className="m2-jam__angka" x={a.x} y={a.y}>
            {a.teks}
          </text>
        ))}

        <text
          className="m2-jam__merek"
          x="120"
          y="152"
          textAnchor="middle"
        >
          SEASONS
        </text>

        <circle className="m2-jam__kaca" cx="120" cy="120" r="97" />

        <g className="m2-jam__jarum m2-jam__jarum--jam">
          <rect x="115" y="64" width="10" height="62" rx="5" />
        </g>
        <g className="m2-jam__jarum m2-jam__jarum--menit">
          <rect x="117.4" y="32" width="5.2" height="92" rx="2.6" />
        </g>
        <circle className="m2-jam__poros" cx="120" cy="120" r="6" />
        <circle cx="120" cy="120" r="2.4" fill="#f7f2e6" />
      </svg>
    </div>
  );
}
