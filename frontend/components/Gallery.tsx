import Image from "next/image";

import { PixelIcon } from "@/components/PixelIcons";
import { galleryShots } from "@/lib/menu";

export default function Gallery() {
  return (
    <section
      id="galeri"
      className="relative overflow-hidden bg-paper py-20 lg:py-28"
    >
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-14">
        <div className="grid gap-x-10 gap-y-6 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p data-reveal className="label text-terra-ink">
              Galeri
            </p>
            <h2
              data-reveal
              className="font-pixel mt-6 max-w-[18ch] text-[clamp(1.5rem,3.2vw,2.4rem)] leading-[1.25] text-ink"
            >
              Sekilas dari dapur kami
            </h2>
          </div>
          <p
            data-reveal
            className="self-end text-[0.98rem] leading-[1.8] text-ink/70 lg:col-span-5 lg:col-start-8"
          >
            Foto apa adanya, bukan hasil styling berlebihan. Semuanya diambil di
            Seasons.
          </p>
        </div>

        <ul
          data-reveal-group
          className="mt-14 grid grid-cols-2 gap-4 sm:gap-5 lg:mt-16 lg:grid-cols-3 lg:gap-6"
        >
          {galleryShots.map((shot, i) => (
            <li
              key={shot.image}
              className="group flex flex-col border border-ink/20 bg-paper transition-colors duration-300 hover:border-terra"
            >
              <div className="relative aspect-[4/5] overflow-hidden bg-cream-2">
                <Image
                  src={shot.image}
                  alt={shot.alt}
                  width={1200}
                  height={1500}
                  sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 30vw"
                  className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                />
              </div>
              <div className="flex items-center justify-between gap-3 border-t border-ink/20 px-3 py-3 lg:px-4">
                <span className="label text-ink/60">
                  Fig. {String(i + 1).padStart(2, "0")}
                </span>
                <span className="label flex items-center gap-2 text-ink">
                  <PixelIcon
                    name="plus"
                    className="hidden h-2.5 w-2.5 text-terra-ink sm:block"
                  />
                  {shot.badge}
                </span>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
