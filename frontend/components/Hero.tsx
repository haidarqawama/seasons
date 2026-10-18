import Image from "next/image";

import {
  DoodleArrowCurve,
  DoodleCup,
  DoodleSpark,
  HandDivider,
  Tape,
} from "@/components/Doodles";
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

      <div className="mx-auto grid max-w-[1440px] items-center gap-16 px-5 pt-12 pb-24 sm:px-8 xl:grid-cols-12 xl:gap-12 xl:px-14 xl:pt-16 xl:pb-28">
        {/* teks */}
        <div className="relative xl:col-span-6 xl:pr-6">
          <p
            data-hero-fade
            className="eyebrow flex flex-wrap items-center gap-x-3 gap-y-2 text-terra-ink"
          >
            <span>Ngopi di Klojen, Malang</span>
            <DoodleSpark
              aria-hidden="true"
              className="h-3.5 w-3.5 text-terra-ink/70"
            />
            <span className="text-ink/70">Buka tiap hari</span>
          </p>

          <div className="relative">
            <h1
              id="hero-title"
              className="display mt-6 text-[clamp(2.6rem,7.6vw,5rem)] text-ink"
            >
              Ngopi enak, cukup di{" "}
              <span className="swoosh italic">dekatmu.</span>
            </h1>
            {/* cangkir kecil sebagai aksen di ruang kosong kanan judul */}
            <DoodleCup
              data-doodle
              className="floaty pointer-events-none absolute right-4 bottom-2 hidden h-16 w-16 text-terra/50 xl:block"
            />
          </div>

          <p
            data-hero-fade
            className="mt-7 max-w-[48ch] text-[1rem] leading-[1.85] text-ink/75"
          >
            Dari kopi susu sampai pizza, semua ada dan harganya bersahabat.
            Mampir buat kerja, ngobrol, atau sekadar melepas penat — kami buka
            dari jam 10 pagi sampai jam 1 pagi.
          </p>

          <div
            data-hero-fade
            className="relative mt-9 flex flex-wrap items-center gap-3"
          >
            <a
              href="#menu"
              data-magnetic
              className="btn-solid pill-hand cursor-pointer bg-terra px-8 py-4 text-[0.76rem] font-semibold tracking-[0.14em] text-ink uppercase transition-colors duration-200 hover:bg-terra-deep"
            >
              Lihat menunya
            </a>
            <a
              href={cafe.grabfood}
              target="_blank"
              rel="noopener noreferrer"
              className="pill-hand cursor-pointer border-[1.5px] border-ink/30 px-8 py-4 text-[0.76rem] font-medium tracking-[0.14em] text-ink uppercase transition-colors duration-200 hover:border-ink hover:bg-ink/5"
            >
              Pesan via GrabFood
            </a>
          </div>

          <div
            data-hero-fade
            className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-4"
          >
            <span className="relative inline-flex items-center gap-3 border-[1.5px] border-ink/15 bg-paper px-5 py-3 pill-hand">
              <span className="relative flex h-2 w-2" aria-hidden="true">
                <span className="live-dot absolute inset-0 rounded-full bg-terra-deep" />
                <span className="absolute inset-0 rounded-full bg-terra/40" />
              </span>
              <p className="text-[0.8rem] font-medium text-ink/80">
                10.00 – 01.00 WIB, setiap hari
              </p>
            </span>
            <p className="hand rotate-[-1.5deg] text-[1.15rem] text-ink/70">
              {cafe.tagline}
            </p>
          </div>
        </div>

        {/* foto produk — ditempel seperti di buku kliping */}
        <div className="relative xl:col-span-6">
          <div className="relative mx-auto mt-6 w-full max-w-[520px] sm:mt-8">
            {/* catatan tangan menunjuk foto utama */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-12 -left-2 z-20 hidden sm:block xl:-left-8"
            >
              <p className="hand -rotate-[7deg] text-[1.4rem] text-terra-ink">
                wajib coba!
              </p>
              <DoodleArrowCurve className="ml-7 h-9 w-9 text-terra-ink/80" />
            </div>

            {/* selotip penempel */}
            <Tape className="-top-3 left-7 -rotate-[7deg]" />
            <Tape className="-top-2 right-10 rotate-[5deg]" />

            {/* foto utama */}
            <figure
              data-hero-media
              className="card-hand relative -rotate-[0.7deg] overflow-hidden bg-cream-deep shadow-[0_34px_80px_-45px_rgba(2,50,50,0.55)]"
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
              <figcaption className="sticker absolute right-4 bottom-4 flex rotate-[-2deg] items-center gap-3 bg-paper px-4 py-2.5">
                <span className="text-[0.8rem] font-semibold text-ink">
                  Kosu OG
                </span>
                <span aria-hidden="true" className="h-3 w-px bg-ink/20" />
                <span className="price text-[0.8rem] text-terra-ink">
                  Rp 24.000
                </span>
              </figcaption>
            </figure>

            {/* foto kecil — gaya tempelan */}
            <figure
              data-hero-media
              className="photo-hand absolute -bottom-9 left-0 w-[37%] max-w-[190px] -rotate-[4deg] p-1.5 sm:-left-6"
            >
              <Tape className="-top-3 left-1/2 w-16 -translate-x-1/2 rotate-[8deg]" />
              <div className="relative aspect-[3/4] w-full overflow-hidden rounded-[0.2rem] bg-cream-deep">
                <Image
                  src="/menu/gepecano.jpg"
                  alt="Gepecano — es kopi hitam dengan sentuhan green apple"
                  width={1000}
                  height={1500}
                  sizes="(max-width: 1024px) 33vw, 190px"
                  className="h-full w-full object-cover"
                />
              </div>
              <figcaption className="hand pt-1.5 pb-0.5 text-center text-[1rem] leading-tight text-ink/80">
                Gepecano
              </figcaption>
            </figure>
          </div>
        </div>
      </div>

      <div className="relative mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-14">
        <HandDivider className="mt-2" />
      </div>
    </section>
  );
}
