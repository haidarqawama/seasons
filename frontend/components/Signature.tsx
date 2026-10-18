import Image from "next/image";

import { DoodleArrow, DoodleStar, Tape } from "@/components/Doodles";
import { signatureCards } from "@/lib/menu";

function BestBadge() {
  return (
    <span
      data-sticker
      className="sticker inline-flex rotate-[-7deg] items-center gap-1.5 bg-terra px-3 py-1 text-[0.6rem] font-semibold tracking-[0.14em] text-ink uppercase"
    >
      <DoodleStar className="h-3 w-3" />
      Best seller
    </span>
  );
}

export default function Signature() {
  return (
    <section
      id="signature"
      className="grain relative overflow-hidden bg-cream py-24 lg:py-32"
    >
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-14">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p data-reveal className="eyebrow text-terra-ink">
              Andalan
            </p>
            <h2
              data-reveal
              className="display mt-5 max-w-[15ch] text-[clamp(2.1rem,5vw,3.5rem)] text-ink"
            >
              Ini yang paling sering{" "}
              <span className="swoosh italic">dipesan</span>
            </h2>
          </div>

          <p
            data-reveal
            className="flex items-center gap-3 pb-2"
            aria-hidden="true"
          >
            <span className="hand rotate-[-2deg] text-[1.3rem] text-terra-ink">
              geser, masih ada
            </span>
            <DoodleArrow className="h-5 w-5 text-terra-ink/80" />
          </p>
        </div>
      </div>

      <div
        className="rail mt-12 flex snap-x snap-mandatory gap-5 overflow-x-auto px-5 pt-6 pb-8 sm:px-8 lg:px-14"
        role="region"
        aria-roledescription="carousel"
        aria-label="Menu andalan Seasons"
        tabIndex={0}
        data-reveal
      >
        {signatureCards.map((card, i) => (
          <article
            key={card.name}
            data-tilt
            className={`group w-[76vw] max-w-[330px] shrink-0 snap-start sm:w-[340px] ${
              i % 2 === 0 ? "rotate-[-1.2deg]" : "rotate-[1.1deg]"
            }`}
          >
            <div className="relative">
              <Tape className="-top-4 left-9 -rotate-[6deg]" />

              <div className="card-hand relative border-[1.5px] border-ink/12 bg-paper p-1.5 shadow-[0_18px_45px_-32px_rgba(2,50,50,0.5)]">
                <div className="card-hand aspect-[3/4] w-full overflow-hidden bg-cream-deep">
                  <Image
                    src={card.image}
                    alt={card.alt}
                    width={1000}
                    height={1500}
                    sizes="(max-width: 640px) 76vw, 340px"
                    className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]"
                  />
                </div>
              </div>

              {card.best && (
                <div className="absolute -top-3 -left-2 z-10">
                  <BestBadge />
                </div>
              )}
            </div>

            <div className="mt-5 flex items-baseline justify-between gap-4">
              <h3 className="display text-[1.65rem] text-ink">{card.name}</h3>
              <p className="price shrink-0 text-[0.95rem] text-terra-ink">
                {card.priceLabel}
              </p>
            </div>
            <p className="mt-2 max-w-[34ch] text-[0.88rem] leading-[1.75] text-ink/70">
              {card.note}
            </p>
          </article>
        ))}

        {/* jarak kanan agar kartu terakhir bisa snap rata */}
        <div aria-hidden="true" className="w-1 shrink-0" />
      </div>
    </section>
  );
}
