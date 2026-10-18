import Image from "next/image";

import { GlitchSprite } from "@/components/Ornaments";
import { PixelIcon } from "@/components/PixelIcons";
import { cafe } from "@/lib/menu";

const strips = [
  { title: "Signature kopi", body: "Es kopi susu base aren, diracik satu-satu." },
  { title: "Makanan", body: "Pizza, pasta, nasi, dan snack gorengan." },
  { title: "Fasilitas", body: "Indoor smoking area, colokan banyak." },
  { title: "Suasana", body: "Ramah buat kerja sampai dini hari." },
];

export default function Hero() {
  return (
    <section
      id="top"
      className="col-lines relative overflow-hidden bg-ink text-cream"
    >
      {/* kata raksasa samar sebagai tekstur latar — sengaja terpotong tepi */}
      <span
        aria-hidden="true"
        className="font-pixel dither-lg pointer-events-none absolute top-1/2 right-[-10vw] hidden -translate-y-1/2 text-[19vw] leading-none whitespace-nowrap text-cream/[0.06] lg:block"
      >
        SEASONS
      </span>

      <div className="relative z-10 mx-auto max-w-[1440px] px-5 pt-[100px] pb-16 sm:px-8 lg:px-14 lg:pt-[132px] lg:pb-20">
        {/* baris meta atas */}
        <div
          data-hero-fade
          className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-y border-cream/20 py-3"
        >
          <span className="label text-cream/70">
            Coffee shop · Klojen, Malang
          </span>
          <span className="label flex items-center gap-3 text-cream/70">
            <span className="relative flex h-2 w-2" aria-hidden="true">
              <span className="live-dot absolute inset-0 bg-terra" />
            </span>
            Buka tiap hari · 10.00 – 01.00 WIB
          </span>
          <span className="label hidden normal-case text-cream/70 lg:block">
            {cafe.instagramHandle}
          </span>
        </div>

        <div className="mt-12 grid gap-14 lg:mt-16 lg:grid-cols-12 lg:gap-10">
          {/* teks */}
          <div className="lg:col-span-7 lg:pr-6">
            <h1
              id="hero-title"
              className="font-pixel text-[clamp(1.6rem,5vw,3.6rem)] leading-[1.16]"
            >
              <span data-hero-line className="block whitespace-nowrap">
                NGOPI ENAK,
              </span>
              <span data-hero-line className="block whitespace-nowrap">
                CUKUP DI
              </span>
              <span
                data-hero-line
                className="block whitespace-nowrap text-terra lg:-ml-[2vw]"
              >
                DEKATMU.
              </span>
            </h1>

            <p
              data-hero-fade
              className="mt-8 max-w-[46ch] text-[0.98rem] leading-[1.85] text-cream/75"
            >
              Dari kopi susu sampai pizza, semua ada dan harganya bersahabat.
              Mampir buat kerja, ngobrol, atau sekadar melepas penat — kami buka
              dari jam 10 pagi sampai jam 1 pagi.
            </p>

            <div
              data-hero-fade
              className="mt-10 flex flex-wrap items-center gap-3"
            >
              <a
                href="#menu"
                data-magnetic
                className="label inline-flex cursor-pointer items-center gap-2 bg-terra px-7 py-4 text-ink transition-colors duration-200 hover:bg-terra-deep"
              >
                Lihat menunya
                <PixelIcon name="arrowRight" className="h-3.5 w-3.5" />
              </a>
              <a
                href={cafe.grabfood}
                target="_blank"
                rel="noopener noreferrer"
                className="label inline-flex cursor-pointer items-center gap-2 border border-cream/35 px-7 py-4 text-cream transition-colors duration-200 hover:border-cream hover:bg-cream/10"
              >
                Pesan via GrabFood
                <PixelIcon name="arrowUpRight" className="h-3.5 w-3.5" />
              </a>
            </div>

            <p
              data-hero-fade
              className="label mt-9 max-w-[38ch] text-cream/60"
            >
              “{cafe.tagline}”
            </p>
          </div>

          {/* foto produk */}
          <div className="lg:col-span-5">
            <figure data-hero-media>
              {/* bingkai garis rambut yang digeser — hanya membungkus foto */}
              <div className="relative">
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 translate-x-3 translate-y-3 border border-cream/30"
                />

                <div className="scanlines relative aspect-[4/5] overflow-hidden bg-cream-2">
                  <Image
                    src="/menu/kosu-og.jpg"
                    alt="Kosu OG — es kopi susu base aren andalan Seasons, difoto di atas latar krem"
                    width={1333}
                    height={2000}
                    loading="eager"
                    fetchPriority="high"
                    sizes="(max-width: 1024px) 90vw, 460px"
                    className="h-full w-full object-cover"
                    data-parallax="3"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-ink/8 mix-blend-multiply"
                  />
                  {/* sapuan scanline saat hero muncul */}
                  <span
                    data-scan
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 z-3 h-24 bg-gradient-to-b from-transparent via-paper/45 to-transparent"
                  />

                  <GlitchSprite className="absolute top-3 left-3 z-4 h-12 w-12 lg:h-14 lg:w-14" />
                </div>
              </div>

              <figcaption className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-cream/20 pt-3">
                <span className="label flex items-center gap-2 text-cream/80">
                  <PixelIcon name="bean" className="h-3.5 w-3.5 text-terra" />
                  Kosu OG · Signature
                </span>
                <span className="metric text-terra">Rp 24.000</span>
              </figcaption>
            </figure>
          </div>
        </div>

        {/* strip fakta — pengganti marquee, garis atas per-kolom dengan jeda */}
        <ul
          data-hero-fade
          className="mt-16 grid gap-x-8 gap-y-8 sm:grid-cols-2 lg:mt-20 lg:grid-cols-4"
        >
          {strips.map((strip) => (
            <li key={strip.title} className="border-t border-cream/25 pt-5">
              <h2 className="font-pixel text-[0.72rem] tracking-[0.06em] text-cream">
                {strip.title}
              </h2>
              <p className="mt-3 text-[0.85rem] leading-[1.7] text-cream/70">
                {strip.body}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
