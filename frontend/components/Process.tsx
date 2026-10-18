import Image from "next/image";

import { ConcentricRings, GlitchSprite } from "@/components/Ornaments";

const steps = [
  {
    n: "01",
    title: "Pilih biji",
    body: "Biji dipilih yang masih segar. Tanggal sangrainya dicatat, bukan cuma dipajang.",
    pos: "lg:left-0 lg:top-[8%]",
  },
  {
    n: "02",
    title: "Giling pas pesanan",
    body: "Digiling begitu ada yang pesan, biar aromanya tidak hilang di jalan.",
    pos: "lg:left-[15%] lg:top-[62%]",
  },
  {
    n: "03",
    title: "Racik di bar",
    body: "Signature diracik satu per satu. Kosu OG pakai base aren, bukan sirup.",
    pos: "lg:left-[57%] lg:top-[22%]",
  },
  {
    n: "04",
    title: "Sajikan nonstop",
    body: "Keluar dari bar jam 10 pagi sampai 1 malam. Setiap hari, tidak pilih hari.",
    pos: "lg:left-[73%] lg:top-[64%]",
  },
];

export default function Process() {
  return (
    <section
      id="proses"
      className="on-ink col-lines relative overflow-hidden bg-ink py-20 text-cream lg:py-28"
    >
      <div className="relative z-10 mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-14">
        <div className="grid gap-x-10 gap-y-6 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <p data-reveal className="label text-terra">
              Proses
            </p>
            <h2
              data-reveal
              className="font-pixel mt-6 text-[clamp(1.5rem,3.2vw,2.4rem)] leading-[1.25] text-cream"
            >
              Dari biji ke meja
            </h2>
          </div>
          <p
            data-reveal
            className="self-end text-[0.98rem] leading-[1.8] text-cream/70 lg:col-span-6 lg:col-start-7"
          >
            Tidak ada dapur rahasia. Empat langkah ini yang terjadi setiap kali
            kamu duduk dan memesan.
          </p>
        </div>

        <div className="relative mt-16 lg:mt-10">
          {/* riak konsentris + foto tengah — versi layar lebar */}
          <div aria-hidden="true" className="absolute inset-0 hidden lg:block">
            <ConcentricRings className="absolute inset-0 h-full w-full text-cream/20" />
            <div className="absolute top-1/2 left-1/2 w-[150px] -translate-x-1/2 -translate-y-1/2">
              <div className="scanlines relative aspect-square overflow-hidden border border-cream/30 bg-cream-2">
                <Image
                  src="/menu/kosu-og.jpg"
                  alt=""
                  width={500}
                  height={500}
                  sizes="150px"
                  className="h-full w-full object-cover"
                />
              </div>
              <GlitchSprite className="absolute -top-3 -left-4 h-10 w-10" />
            </div>
          </div>

          {/* versi ponsel: riak tetap jadi latar, foto di tengah */}
          <div aria-hidden="true" className="relative aspect-[4/3] lg:hidden">
            <ConcentricRings className="absolute inset-0 h-full w-full text-cream/20" />
            <div className="absolute top-1/2 left-1/2 w-[112px] -translate-x-1/2 -translate-y-1/2">
              <div className="scanlines relative aspect-square overflow-hidden border border-cream/30 bg-cream-2">
                <Image
                  src="/menu/kosu-og.jpg"
                  alt=""
                  width={400}
                  height={400}
                  sizes="112px"
                  className="h-full w-full object-cover"
                />
              </div>
              <GlitchSprite className="absolute -top-2.5 -left-3 h-8 w-8" />
            </div>
          </div>

          <ol
            data-reveal-group
            className="relative mt-10 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:mt-0 lg:block lg:aspect-[16/10]"
          >
            {steps.map((step) => (
              <li
                key={step.n}
                className={`border border-cream/30 bg-ink/85 p-5 backdrop-blur-[2px] lg:absolute lg:w-[clamp(230px,21vw,290px)] ${step.pos}`}
              >
                <div className="flex items-baseline gap-3">
                  <span className="label shrink-0 text-terra">{step.n}.</span>
                  <h3 className="font-pixel text-[0.95rem] leading-[1.35] text-cream">
                    {step.title}
                  </h3>
                </div>
                <p className="mt-4 text-[0.85rem] leading-[1.7] text-cream/70">
                  {step.body}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
