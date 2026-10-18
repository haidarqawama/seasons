import type { ReactNode, SVGProps } from "react";

/**
 * Satu kumpulan ornamen garis tangan (hand-drawn).
 * Aturan gambar yang dipakai seragam di seluruh halaman:
 * - tanpa isi (fill none), hanya garis
 * - ujung & sambungan bulat
 * - ketebalan 1.7 supaya terasa seperti spidol tipis
 * - bentuk sengaja tidak simetris supaya tidak terlihat seperti ikon library
 * Semua ornamen murni dekoratif: aria-hidden, tidak bisa difokus, tidak menangkap klik.
 */

type DoodleProps = SVGProps<SVGSVGElement> & { children?: ReactNode };

function Svg({ children, viewBox = "0 0 24 24", ...rest }: DoodleProps) {
  return (
    <svg
      viewBox={viewBox}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...rest}
    >
      {children}
    </svg>
  );
}

/* ---------- kopi & makanan ---------- */

export function DoodleCup(props: SVGProps<SVGSVGElement>) {
  return (
    <Svg viewBox="0 0 48 48" {...props}>
      <path d="M11.6 21.4c-3.1 9.9 1.7 15.4 12.3 15.5 10.3.1 14.5-6.2 12.5-15.1" />
      <path d="M10.8 21.1c8.4-1.9 19.2-2.4 26.5-.4" />
      <path d="M36.7 24.7c3.8-.9 6.6.9 6.4 4-.1 3-3 5-6.9 4.2" />
      <path d="M16.9 11.6c-2.2 2.7-.6 4.5.5 6.2 1 1.6-.7 3-1.8 4.1" />
      <path d="M24 8.9c-2.1 2.8-.5 4.6.6 6.3 1 1.7-.4 3.2-1.5 4.2" />
      <path d="M31.3 11.9c-1.9 2.5-.4 4.2.6 5.8" />
      <path d="M15.4 38.9c5.6.8 11 .7 17.1-.2" />
    </Svg>
  );
}

export function DoodleBean(props: SVGProps<SVGSVGElement>) {
  return (
    <Svg {...props}>
      <path d="M15.5 3.8c4.4 1.4 5.9 6.3 3.5 10.7-2.2 4.3-7.2 5.9-11.2 4-4-1.9-4.6-7.3-1.6-11.1 2.3-2.9 5.7-3.7 9.3-3.6z" />
      <path d="M16.6 4.6c-3.1 2.5-4.7 4.4-6.4 7.9-1.2 2.4-2 4.4-2.8 6.9" />
    </Svg>
  );
}

export function DoodleLeaf(props: SVGProps<SVGSVGElement>) {
  return (
    <Svg {...props}>
      <path d="M6.7 20.3C3.8 15.5 5.9 8.8 12.6 5.6c3.9-1.9 8.3-1.4 11-.5-.9 6.8-2.9 11.8-7.3 14.1-3.2 1.6-7 .8-9.6 1.1z" />
      <path d="M7.3 20c3-3.8 7.1-7.9 11.5-11.2" />
      <path d="M12.9 16.7c-.6-1.5-.8-2.6-.7-4.1" />
      <path d="M15.7 14.1c1.4.3 2.4.6 3.5 1.3" />
    </Svg>
  );
}

/* ---------- tanda & coretan ---------- */

export function DoodleStar(props: SVGProps<SVGSVGElement>) {
  return (
    <Svg {...props}>
      <path d="M12.2 3.6c1 2 1.5 3.3 2.1 5.2 2.1.3 3.4.6 5.4 1.2-1.5 1.5-2.5 2.6-3.8 4.4.4 1.9.7 3.1 1.1 5.1-1.9-1.2-3-1.8-4.9-2.6-1.7.9-2.8 1.6-4.7 2.7.5-2 .8-3.3 1.4-5.1-1.2-1.6-2.1-2.8-3.3-4.4 2-.6 3.2-.9 5.1-1.2.5-1.9.9-3.1 1.6-5.3z" />
    </Svg>
  );
}

export function DoodleSpark(props: SVGProps<SVGSVGElement>) {
  return (
    <Svg {...props}>
      <path d="M11.8 4.4c.5 1.9.7 3.1.6 4.6" />
      <path d="M11.9 15.4c.1 1.4-.1 2.5-.5 4.2" />
      <path d="M4.6 11.9c1.9-.3 3.1-.2 4.6 0" />
      <path d="M15.3 11.6c1.4-.2 2.5-.3 4.2-.1" />
    </Svg>
  );
}

export function DoodleArrow(props: SVGProps<SVGSVGElement>) {
  return (
    <Svg {...props}>
      <path d="M3.2 13.8c5.3-3.5 11.6-4.7 17.4-3.4" />
      <path d="M15.6 4.8c1.9 2 3.6 3.6 5.5 5.4-2.1 1.8-3.8 3.3-5.7 5.4" />
    </Svg>
  );
}

export function DoodleArrowCurve(props: SVGProps<SVGSVGElement>) {
  return (
    <Svg {...props}>
      <path d="M6.4 2.9c4.3 1.5 6.9 4.5 7.9 9.4.5 2.4.6 4.5.3 6.9" />
      <path d="M11.2 15.6c1.7 1.5 3 2.8 4.4 4.3-1.9 1-3.5 1.9-5.2 3.2" />
    </Svg>
  );
}

export function DoodleSquiggle(props: SVGProps<SVGSVGElement>) {
  return (
    <Svg viewBox="0 0 200 12" preserveAspectRatio="none" {...props}>
      <path
        d="M2.4 7.6c12.6-3.4 24.4 2.4 36.6.4 12.2-2 24.2-3.4 36.4-.6 12.2 2.8 24.4-3.2 36.6-.8 12.2 2.4 24.4 2.2 36.6.6 12.2-1.6 24.4-3.2 36.4-.2"
        vectorEffect="non-scaling-stroke"
      />
    </Svg>
  );
}

export function DoodleQuote(props: SVGProps<SVGSVGElement>) {
  return (
    <Svg {...props}>
      <path d="M9.4 6.6c-3 1.2-4.6 3.6-4.6 7.2v3.3h5.6v-5.6H7.1c.2-1.8 1-3 2.5-3.7z" />
      <path d="M18.6 6.4c-3 1.3-4.6 3.7-4.5 7.3l.1 3.3 5.5-.1-.1-5.6-3.2.1c.2-1.8 1-2.9 2.6-3.6z" />
    </Svg>
  );
}

/* ---------- ikon fasilitas ---------- */

export function DoodleCigarette(props: SVGProps<SVGSVGElement>) {
  return (
    <Svg {...props}>
      <path d="M2.6 15.3c4.9-.9 8.9-1 13.7-.5" />
      <path d="M2.9 18.1c4.5-.8 8.4-.9 13.1-.4" />
      <path d="M17.5 14.5c1.9-.1 2.9.8 2.8 1.9-.1 1-1 1.7-2.5 1.7" />
      <path d="M14.7 12.1c1.6-1.4.9-2.9.1-3.9-.8-1.1-.4-2 .6-2.7" />
      <path d="M11.3 12.3c1.5-1.5.8-3 .1-4" />
    </Svg>
  );
}

export function DoodleLaptop(props: SVGProps<SVGSVGElement>) {
  return (
    <Svg {...props}>
      <path d="M6.1 7.1c3.7-.6 7-.5 10.9-.1.5 2.3.7 4.2.6 6.6-3.8.5-7.4.5-11.3.1-.3-2.5-.4-4.3-.2-6.6z" />
      <path d="M3.2 16.4c5.4.8 10.3.8 16.4.1" />
      <path d="M9.4 20.2c2.9.5 5.1.5 7.9 0" />
      <path d="M4.6 5.4c.4 1.6.6 2.8.6 4.2" />
    </Svg>
  );
}

export function DoodleMoon(props: SVGProps<SVGSVGElement>) {
  return (
    <Svg {...props}>
      <path d="M13.9 3.7c-3.6.9-5.9 4.1-5.3 7.6.6 3.8 4.1 6.2 7.9 5.5 2.3-.4 4.1-1.9 5-3.7-1.3.6-2.6.9-4 .7-3.7-.6-6-3.9-5.3-7.4.3-1.3 1-2.4 1.7-2.7z" />
      <path d="M18.8 15.6c0 1 .1 1.7.2 2.6" />
      <path d="M17.5 16.9c.9-.1 1.6-.1 2.5 0" />
    </Svg>
  );
}

export function DoodleClock(props: SVGProps<SVGSVGElement>) {
  return (
    <Svg {...props}>
      <path d="M12.2 3.6c4.5-.2 8.2 3.4 8.3 8.1.1 4.6-3.5 8.4-8.1 8.5-4.7.1-8.5-3.5-8.6-8.1-.1-4.7 3.4-8.3 8.4-8.5z" />
      <path d="M12.1 7.5c.1 2 .1 3.5.2 5.2 1.3.8 2.3 1.4 3.3 2.1" />
    </Svg>
  );
}

export function DoodlePin(props: SVGProps<SVGSVGElement>) {
  return (
    <Svg {...props}>
      <path d="M12.4 20.9c-2.6-2.8-5.8-5.9-5.7-9.7.1-3.4 2.6-5.9 5.9-5.9 3.4 0 5.9 2.5 5.8 6-.1 3.7-3.4 6.9-6 9.6z" />
      <path d="M12.3 8.1c1.6-.1 2.7.9 2.7 2.4-.1 1.5-1.2 2.5-2.6 2.5-1.5 0-2.6-1-2.6-2.5 0-1.5 1-2.4 2.5-2.4z" />
    </Svg>
  );
}

export function DoodleBag(props: SVGProps<SVGSVGElement>) {
  return (
    <Svg {...props}>
      <path d="M5.4 8.2c4.3-.7 8.6-.7 13.2-.1l-1.3 11.4c-3.5.6-7 .6-10.6.1z" />
      <path d="M9.1 8.1c-.3-2.3 1-3.8 2.9-3.9 1.9 0 3.3 1.4 3.2 3.7" />
    </Svg>
  );
}

export function DoodleInstagram(props: SVGProps<SVGSVGElement>) {
  return (
    <Svg {...props}>
      <path d="M7.4 3.6c3.1-.5 5.8-.5 9.2-.1 2.2.3 3.6 1.7 3.8 3.9.3 3.2.3 5.8-.1 9-.3 2.2-1.7 3.6-3.9 3.8-3.2.3-5.8.3-8.9-.1-2.2-.3-3.6-1.7-3.8-3.9-.3-3.1-.3-5.7.1-8.9.3-2.2 1.6-3.6 3.6-3.7z" />
      <path d="M12.1 8.3c2.1-.1 3.8 1.6 3.8 3.7.1 2.1-1.5 3.8-3.6 3.9-2.1 0-3.8-1.6-3.9-3.7 0-2.1 1.6-3.8 3.7-3.9z" />
      <path d="M17.1 6.6c.3.3.4.5.5.8" />
    </Svg>
  );
}

/* ---------- potongan scrapbook ---------- */

/** Selotip kertas: tepi atas-bawah bergerigi seperti disobek. */
export function Tape({ className = "" }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`tape pointer-events-none ${className}`}
    />
  );
}

/**
 * Pemisah antar bagian: satu garis bergelombang tangan dengan
 * beberapa doodle kecil menempel di tengahnya.
 */
export function HandDivider({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`relative flex h-12 items-center justify-center ${className}`}
    >
      <DoodleSquiggle className="absolute inset-x-0 top-1/2 h-4 w-full -translate-y-1/2 text-ink/20" />
      <span className="relative flex items-center gap-3 px-4">
        <DoodleBean className="h-4 w-3 -rotate-12 text-terra-ink" />
        <DoodleStar className="twinkle h-3.5 w-3.5 text-honey" />
        <DoodleLeaf className="h-5 w-5 -rotate-12 text-leaf" />
        <DoodleSpark className="h-3 w-3 text-terra" />
        <DoodleCup className="h-5 w-5 text-ink/60" />
      </span>
    </div>
  );
}
