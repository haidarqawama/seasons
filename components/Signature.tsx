import Image from "next/image";

import { signatureCards } from "@/lib/menu";

function BestBadge() {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-terra px-3 py-1 text-[0.6rem] font-semibold tracking-[0.14em] text-ink uppercase">
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="h-3 w-3"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M12 3.5l2.35 5.4 5.85.52-4.42 3.86 1.3 5.72L12 15.9l-5.08 3.1 1.3-5.72L3.8 9.42l5.85-.52L12 3.5z" />
      </svg>
      Best seller
    </span>
  );
}

export default function Signature() {
  return (
    <section id="signature" className="grain relative overflow-hidden bg-cream py-24 lg:py-32">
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
            className="flex items-center gap-3 pb-2 text-[0.76rem] font-semibold tracking-[0.12em] text-ink/70 uppercase"
          >
            Geser, masih ada
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="h-4 w-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M4 12h15" />
              <path d="M13.5 6.5L19 12l-5.5 5.5" />
            </svg>
          </p>
        </div>
      </div>

      <div
        className="rail mt-12 flex snap-x snap-mandatory gap-5 overflow-x-auto px-5 pb-8 sm:px-8 lg:px-14"
        role="region"
        aria-roledescription="carousel"
        aria-label="Menu andalan Seasons"
        tabIndex={0}
        data-reveal
      >
        {signatureCards.map((card) => (
          <article
            key={card.name}
            data-tilt
            className="group w-[76vw] max-w-[330px] shrink-0 snap-start sm:w-[340px]"
          >
            <div className="relative overflow-hidden rounded-2xl border border-ink/8 bg-paper shadow-[0_18px_45px_-32px_rgba(2,50,50,0.45)]">
              <div className="aspect-[3/4] w-full overflow-hidden">
                <Image
                  src={card.image}
                  alt={card.alt}
                  width={1000}
                  height={1500}
                  sizes="(max-width: 640px) 76vw, 340px"
                  className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]"
                />
              </div>
              {card.best && (
                <div className="absolute top-4 left-4">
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
