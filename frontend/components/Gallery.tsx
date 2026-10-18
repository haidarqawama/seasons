import Image from "next/image";

import { DoodleLeaf, DoodleSpark, HandDivider, Tape } from "@/components/Doodles";
import { galleryShots } from "@/lib/menu";

/** Sudut tempelan bergantian supaya terasa seperti album yang diisi manual. */
const tilts = ["-rotate-[1.4deg]", "rotate-[1.2deg]", "-rotate-[0.9deg]"];
const tapeAngles = ["rotate-[6deg]", "-rotate-[5deg]", "rotate-[4deg]"];

export default function Gallery() {
  return (
    <section
      id="galeri"
      className="grain relative overflow-hidden bg-paper py-24 lg:py-32"
    >
      <DoodleLeaf
        data-doodle
        className="pointer-events-none absolute -right-20 bottom-16 hidden h-64 w-64 -scale-x-100 text-leaf/25 lg:block"
      />

      <div className="relative mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-14">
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
            className="hand max-w-[24ch] pb-2 text-[1.3rem] text-ink/70"
          >
            tanpa banyak kata — lihat aja dulu
          </p>
        </div>

        <div
          data-reveal-group
          className="mt-16 grid grid-cols-2 gap-5 sm:gap-6 lg:grid-cols-3 lg:gap-8"
        >
          {galleryShots.map((shot, i) => (
            <figure
              key={shot.image}
              className={`photo-hand group relative p-2 pb-3 ${tilts[i % tilts.length]} ${
                i % 3 === 1 ? "lg:mt-10" : ""
              }`}
            >
              <Tape
                className={`-top-3 left-1/2 w-16 -translate-x-1/2 ${tapeAngles[i % tapeAngles.length]}`}
              />

              <div
                className={`relative w-full overflow-hidden rounded-[0.2rem] bg-cream-deep ${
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

              <figcaption className="hand flex items-center justify-center gap-2 pt-2 text-[1.1rem] leading-tight text-ink/75">
                <DoodleSpark aria-hidden="true" className="h-3 w-3 text-terra" />
                {shot.badge}
              </figcaption>
            </figure>
          ))}
        </div>

        <HandDivider className="mt-16" />
      </div>
    </section>
  );
}
