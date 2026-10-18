import Image from "next/image";

import { cafe } from "@/lib/menu";

export default function Hero() {
  return (
    <section
      id="top"
      className="grain relative overflow-hidden bg-cream pt-[72px] text-ink"
    >
      {/* cahaya hangat di latar */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 -left-32 h-[480px] w-[480px] rounded-full bg-terra/20 blur-[130px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-[-8%] bottom-[-16%] h-[420px] w-[420px] rounded-full bg-sage/30 blur-[120px]"
      />

      <div className="mx-auto grid max-w-[1440px] items-center gap-16 px-5 pt-12 pb-24 sm:px-8 lg:grid-cols-12 lg:gap-12 lg:px-14 lg:pt-16 lg:pb-28">
        {/* teks */}
        <div className="lg:col-span-6 lg:pr-6">
          <p
            data-hero-fade
            className="eyebrow flex flex-wrap items-center gap-x-3 gap-y-2 text-terra-ink"
          >
            <span>Ngopi di Klojen, Malang</span>
            <span aria-hidden="true" className="h-px w-8 bg-terra/70" />
            <span className="text-ink/70">Buka tiap hari</span>
          </p>

          <h1
            id="hero-title"
            className="display mt-6 text-[clamp(2.6rem,7.6vw,5rem)] text-ink"
          >
            Ngopi enak, cukup di{" "}
            <span className="swoosh italic">dekatmu.</span>
          </h1>

          <p
            data-hero-fade
            className="mt-7 max-w-[48ch] text-[1rem] leading-[1.85] text-ink/75"
          >
            Dari kopi susu sampai pizza, semua ada dan harganya bersahabat.
            Mampir buat kerja, ngobrol, atau sekadar melepas penat — kami buka
            dari jam 10 pagi sampai jam 1 pagi.
          </p>

          <div data-hero-fade className="mt-9 flex flex-wrap items-center gap-3">
            <a
              href="#menu"
              data-magnetic
              className="btn-solid cursor-pointer rounded-full bg-terra px-8 py-4 text-[0.76rem] font-semibold tracking-[0.14em] text-ink uppercase transition-colors duration-200 hover:bg-terra-deep"
            >
              Lihat menunya
            </a>
            <a
              href={cafe.grabfood}
              target="_blank"
              rel="noopener noreferrer"
              className="cursor-pointer rounded-full border border-ink/30 px-8 py-4 text-[0.76rem] font-medium tracking-[0.14em] text-ink uppercase transition-colors duration-200 hover:border-ink hover:bg-ink/5"
            >
              Pesan via GrabFood
            </a>
          </div>

          <div
            data-hero-fade
            className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-4"
          >
            <span className="inline-flex items-center gap-3 rounded-full border border-ink/15 bg-paper px-5 py-3">
              <span className="relative flex h-2 w-2" aria-hidden="true">
                <span className="live-dot absolute inset-0 rounded-full bg-terra-deep" />
                <span className="absolute inset-0 rounded-full bg-terra/40" />
              </span>
              <p className="text-[0.8rem] font-medium text-ink/80">
                10.00 – 01.00 WIB, setiap hari
              </p>
            </span>
            <p className="text-[0.88rem] leading-snug text-ink/65 italic">
              {cafe.tagline}
            </p>
          </div>
        </div>

        {/* foto produk — kolase dua foto */}
        <div className="relative lg:col-span-6">
          <div className="relative mx-auto w-full max-w-[520px]">
            {/* foto utama */}
            <figure
              data-hero-media
              className="relative overflow-hidden rounded-[28px] bg-cream-deep shadow-[0_34px_80px_-45px_rgba(2,50,50,0.55)]"
            >
              <div className="aspect-[4/5] w-full">
                <Image
                  src="/menu/kosu-og.jpg"
                  alt="Kosu OG — es kopi susu base aren andalan Seasons, difoto di atas latar krem"
                  width={1333}
                  height={2000}
                  loading="eager"
                  fetchPriority="high"
                  sizes="(max-width: 1024px) 88vw, 520px"
                  className="h-full w-full object-cover"
                  data-parallax="4"
                />
              </div>
              <figcaption className="absolute right-4 bottom-4 flex items-center gap-3 rounded-full bg-paper px-4 py-2.5 shadow-[0_6px_20px_-8px_rgba(2,50,50,0.35)]">
                <span className="text-[0.8rem] font-semibold text-ink">
                  Kosu OG
                </span>
                <span aria-hidden="true" className="h-3 w-px bg-ink/20" />
                <span className="price text-[0.8rem] text-terra-ink">
                  Rp 24.000
                </span>
              </figcaption>
            </figure>

            {/* foto kecil — gaya stiker */}
            <figure
              data-hero-media
              className="absolute -bottom-9 left-0 w-[37%] max-w-[190px] -rotate-3 overflow-hidden rounded-2xl border-[5px] border-paper bg-cream-deep shadow-[0_20px_45px_-22px_rgba(2,50,50,0.55)] sm:-left-5"
            >
              <div className="aspect-[3/4] w-full">
                <Image
                  src="/menu/gepecano.jpg"
                  alt="Gepecano — es kopi hitam dengan sentuhan green apple"
                  width={1000}
                  height={1500}
                  sizes="(max-width: 1024px) 33vw, 190px"
                  className="h-full w-full object-cover"
                />
              </div>
              <figcaption className="absolute inset-x-0 bottom-0 bg-paper/95 px-3 py-1.5 text-center text-[0.6rem] font-semibold tracking-[0.14em] text-ink uppercase">
                Gepecano
              </figcaption>
            </figure>
          </div>
        </div>
      </div>
    </section>
  );
}
