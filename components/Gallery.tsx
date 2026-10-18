import Image from "next/image";

import { galleryShots } from "@/lib/menu";

export default function Gallery() {
  return (
    <section id="galeri" className="bg-paper py-24 lg:py-32">
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-14">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p data-reveal className="eyebrow text-terra-ink">
              Galeri
            </p>
            <h2
              data-reveal
              className="display mt-5 max-w-[16ch] text-[clamp(2.1rem,5vw,3.5rem)] text-ink"
            >
              Sekilas dari <span className="swoosh italic">dapur kami</span>
            </h2>
          </div>
          <p
            data-reveal
            className="max-w-[38ch] pb-2 text-[0.92rem] leading-[1.8] text-ink/75"
          >
            Tanpa banyak kata — langsung lihat aja.
          </p>
        </div>

        <div
          data-reveal-group
          className="mt-14 grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-3"
        >
          {galleryShots.map((shot, i) => (
            <figure
              key={shot.image}
              className={`group relative overflow-hidden rounded-2xl bg-cream-deep ${
                shot.tall ? "row-span-1" : ""
              } ${i % 3 === 1 ? "lg:mt-10" : ""}`}
            >
              <div
                className={`w-full overflow-hidden ${
                  shot.tall ? "aspect-[3/4]" : "aspect-[4/5]"
                }`}
              >
                <Image
                  src={shot.image}
                  alt={shot.alt}
                  width={1200}
                  height={1500}
                  sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 30vw"
                  className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.05]"
                />
              </div>
              <figcaption className="absolute bottom-3 left-3 rounded-full bg-ink/90 px-3.5 py-1.5 text-[0.6rem] font-semibold tracking-[0.16em] text-cream uppercase opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-within:opacity-100">
                {shot.badge}
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
