"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

/**
 * Layar pembuka singkat (< 1.6s). Gerakan utama memakai CSS animation
 * sehingga tetap hilang walau JavaScript gagal; ini hanya menambah
 * status loading dan menghapus elemen dari alur setelah selesai.
 */
export default function Preloader() {
  const [done, setDone] = useState(false);

  useEffect(() => {
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const timeout = window.setTimeout(() => setDone(true), reduced ? 0 : 1700);
    return () => window.clearTimeout(timeout);
  }, []);

  if (done) return null;

  return (
    <div
      className="preloader grain fixed inset-0 z-[100] flex items-center justify-center bg-cream"
      aria-hidden="true"
    >
      <div className="preloader__mark flex w-40 flex-col items-center gap-6 sm:w-48">
        <Image
          src="/logo/hijau.png"
          alt=""
          width={192}
          height={192}
          loading="eager"
          className="h-auto w-full"
        />
        <div className="h-px w-full overflow-hidden bg-ink/15">
          <div className="preloader__bar h-full w-full bg-terra" />
        </div>
      </div>
    </div>
  );
}
