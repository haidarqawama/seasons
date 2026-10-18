import Image from "next/image";

import { PixelIcon } from "@/components/PixelIcons";
import { cafe } from "@/lib/menu";

export default function Cta() {
  return (
    <section className="on-ink relative overflow-hidden bg-ink text-cream">
      <div className="relative flex min-h-[560px] flex-col justify-end lg:min-h-[680px]">
        <Image
          src="/gallery/coffee-flatlay.jpg"
          alt=""
          fill
          sizes="100vw"
          className="object-cover"
        />
        <span aria-hidden="true" className="absolute inset-0 bg-ink/55" />
        <span
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-ink via-ink/45 to-ink/10"
        />
        <div
          aria-hidden="true"
          className="scanlines-light scanlines absolute inset-0 overflow-hidden"
        />

        {/* sapuan scanline sekali saat section ini masuk layar */}
        <span
          data-sweep
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-2 h-32 bg-gradient-to-b from-transparent via-paper/15 to-transparent"
        />

        <div className="relative z-10 mx-auto w-full max-w-[1440px] px-5 py-16 sm:px-8 lg:px-14 lg:py-20">
          <div
            data-reveal
            aria-hidden="true"
            className="grid grid-cols-2 gap-x-8 lg:grid-cols-4"
          >
            <span className="rule block opacity-60" />
            <span className="rule block opacity-60" />
            <span className="rule block opacity-60" />
            <span className="rule block opacity-60" />
          </div>

          <div className="mt-10 grid gap-x-10 gap-y-9 lg:mt-12 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-6">
              <h2 className="font-pixel text-[clamp(2.2rem,5.4vw,6.5rem)] leading-[1.04] text-cream">
                <span className="block whitespace-nowrap">MAMPIR,</span>
                <span className="block whitespace-nowrap text-terra">YA.</span>
              </h2>
            </div>

            <div className="lg:col-span-5 lg:col-start-8">
              <p className="text-[0.98rem] leading-[1.8] text-cream/80">
                Kami buka setiap hari dari jam 10 pagi sampai 1 malam. Mau
                ngobrol, kerja, atau sekadar lewat — pintunya selalu kebuka.
              </p>

              <div className="mt-8 flex flex-wrap gap-3">
                <a
                  href={cafe.grabfood}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-magnetic
                  className="label inline-flex cursor-pointer items-center gap-2 bg-terra px-7 py-4 text-ink transition-colors duration-200 hover:bg-terra-deep"
                >
                  Pesan via GrabFood
                  <PixelIcon name="arrowUpRight" className="h-3.5 w-3.5" />
                </a>
                <a
                  href={cafe.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="label inline-flex cursor-pointer items-center gap-2 border border-cream/40 px-7 py-4 text-cream transition-colors duration-200 hover:border-cream hover:bg-cream/10"
                >
                  <PixelIcon name="instagram" className="h-4 w-4" />
                  <span className="normal-case">{cafe.instagramHandle}</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
