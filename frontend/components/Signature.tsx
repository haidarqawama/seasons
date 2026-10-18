import Image from "next/image";

import { PixelIcon } from "@/components/PixelIcons";
import { signatureCards } from "@/lib/menu";

/** Meta ringkas per kartu. Fakta harga & nama tetap dari lib/menu.ts. */
const meta: Record<string, string> = {
  "Kosu OG": "Signature kopi susu",
  Gepecano: "Black series",
  "Rona Muda": "Mocktail yoghurt",
  "Chocolate Series": "Cokelat · 3 varian",
  "Pasta Series": "Makanan · 3 varian",
  "Pizza Series": "Makanan · 3 varian",
};

export default function Signature() {
  return (
    <section
      id="signature"
      className="relative overflow-hidden bg-paper py-20 lg:py-28"
    >
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-14">
        <div className="grid gap-x-10 gap-y-8 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <p data-reveal className="label text-terra-ink">
              Andalan
            </p>
            <h2
              data-reveal
              className="font-pixel mt-6 max-w-[18ch] text-[clamp(1.5rem,3.2vw,2.4rem)] leading-[1.25] text-ink"
            >
              Paling sering dipesan
            </h2>
          </div>

          <div className="lg:col-span-6 lg:col-start-7">
            <p
              data-reveal
              className="max-w-[46ch] text-[0.98rem] leading-[1.8] text-ink/75"
            >
              Enam yang paling sering keluar dari bar. Kopi susu base aren,
              americano dengan sentuhan buah, mocktail, sampai pizza tipis yang
              tepinya renyah.
            </p>
            <a
              href="#menu"
              className="label mt-8 inline-flex cursor-pointer items-center gap-3 border border-ink px-6 py-4 text-ink transition-colors duration-200 hover:bg-ink hover:text-cream"
            >
              Lihat semua menu
              <PixelIcon name="arrowRight" className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>

        <ul
          data-reveal-group
          className="mt-16 grid md:grid-cols-3 lg:mt-20"
        >
          {signatureCards.map((card, i) => (
            <li
              key={card.name}
              className={`group flex flex-col border-t border-ink/20 pt-8 pb-10 md:px-7 ${
                i % 3 === 0 ? "md:pl-0" : "md:border-l md:border-ink/20"
              } ${i % 3 === 2 ? "md:pr-0" : ""}`}
            >
              <p className="label text-center text-ink/60">
                ({meta[card.name] ?? "Menu"} · {card.priceLabel})
              </p>

              <h3 className="font-pixel mt-4 flex items-baseline justify-center gap-2 text-center text-[1.1rem] leading-[1.3] text-ink">
                {card.name}
                {card.best && (
                  <PixelIcon
                    name="best"
                    className="h-3 w-3 shrink-0 text-terra-ink"
                  />
                )}
              </h3>

              <div className="relative mt-6 aspect-[4/5] overflow-hidden bg-cream-2">
                <Image
                  src={card.image}
                  alt={card.alt}
                  width={1000}
                  height={1500}
                  sizes="(max-width: 768px) 90vw, 30vw"
                  className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.02]"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 border border-transparent transition-colors duration-300 group-hover:border-terra"
                />
              </div>

              <p className="mt-5 text-center text-[0.88rem] leading-[1.75] text-ink/70">
                {card.note}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
