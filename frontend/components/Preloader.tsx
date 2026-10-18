"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

const BLOCKS = 14;

/**
 * Tirai pembuka singkat (< 1.7s). Gerakan utama memakai CSS animation
 * sehingga tetap hilang walau JavaScript gagal.
 */
export default function Preloader() {
  const [done, setDone] = useState(false);

  useEffect(() => {
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const timeout = window.setTimeout(() => setDone(true), reduced ? 0 : 1650);
    return () => window.clearTimeout(timeout);
  }, []);

  if (done) return null;

  return (
    <div
      aria-hidden="true"
      className="preloader scanlines fixed inset-0 z-[100] flex items-center justify-center bg-ink text-cream"
    >
      <div className="preloader__mark w-[66vw] max-w-[260px]">
        <Image
          src="/logo/putih.png"
          alt=""
          width={200}
          height={200}
          loading="eager"
          className="mx-auto h-auto w-24 sm:w-28"
        />
        <p className="label mt-7 text-center text-cream/70">
          Seasons Coffee Malang
        </p>
        <div className="mt-5 flex justify-between gap-[3px]">
          {Array.from({ length: BLOCKS }).map((_, i) => (
            <span
              key={i}
              className="pl-block h-3 flex-1 bg-terra"
              style={{ animationDelay: `${i * 55}ms` }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
