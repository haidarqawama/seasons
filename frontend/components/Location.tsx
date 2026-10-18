import { PixelMapArt } from "@/components/Ornaments";
import { PixelIcon } from "@/components/PixelIcons";
import { cafe } from "@/lib/menu";

export default function Location() {
  return (
    <section
      id="lokasi"
      className="relative overflow-hidden bg-cream py-20 lg:py-28"
    >
      <div className="mx-auto grid max-w-[1440px] gap-14 px-5 sm:px-8 lg:grid-cols-12 lg:gap-10 lg:px-14">
        <div className="lg:col-span-5">
          <p data-reveal className="label text-terra-ink">
            Lokasi & jam
          </p>
          <h2
            data-reveal
            className="font-pixel mt-6 text-[clamp(1.5rem,3.2vw,2.4rem)] leading-[1.25] text-ink"
          >
            Mampir kapan aja
          </h2>

          <dl data-reveal className="mt-12">
            <div className="border-t border-ink/25 pt-5">
              <dt className="label flex items-center gap-2.5 text-ink/60">
                <PixelIcon name="pin" className="h-4 w-4 text-terra-ink" />
                Alamat
              </dt>
              <dd className="mt-4 text-[0.98rem] leading-[1.85] text-ink/85">
                {cafe.addressLines.map((line) => (
                  <span key={line} className="block">
                    {line}
                  </span>
                ))}
                <span className="label mt-3 block text-ink/60">
                  {cafe.landmark}
                </span>
              </dd>
            </div>

            <div className="mt-9 border-t border-ink/25 pt-5">
              <dt className="label flex items-center gap-2.5 text-ink/60">
                <PixelIcon name="moon" className="h-4 w-4 text-terra-ink" />
                Jam buka
              </dt>
              <dd className="mt-4 flex items-center gap-3 text-[0.98rem] text-ink/85">
                <span className="relative flex h-2 w-2" aria-hidden="true">
                  <span className="live-dot absolute inset-0 bg-terra-deep" />
                </span>
                {cafe.hours}
              </dd>
            </div>
          </dl>

          <div data-reveal className="mt-11 flex flex-wrap gap-3">
            <a
              href={cafe.maps}
              target="_blank"
              rel="noopener noreferrer"
              data-magnetic
              className="label inline-flex cursor-pointer items-center gap-2 bg-ink px-7 py-4 text-cream transition-colors duration-200 hover:bg-ink-2"
            >
              Buka rute di Maps
              <PixelIcon name="arrowUpRight" className="h-3.5 w-3.5" />
            </a>
            <a
              href={cafe.instagram}
              target="_blank"
              rel="noopener noreferrer"
              className="label inline-flex cursor-pointer items-center gap-2 border border-ink/35 px-7 py-4 text-ink transition-colors duration-200 hover:border-ink hover:bg-ink/5"
            >
              <PixelIcon name="instagram" className="h-4 w-4" />
              Tanya via DM
            </a>
          </div>
        </div>

        <div data-reveal className="lg:col-span-6 lg:col-start-7">
          <div className="border border-ink/25 bg-paper">
            <div className="flex items-center justify-between gap-4 border-b border-ink/20 px-4 py-3">
              <span className="label text-ink/60">Peta · Klojen</span>
              <span className="label flex items-center gap-2 text-ink/60">
                <span aria-hidden="true" className="h-2 w-2 bg-terra" />
                Seasons
              </span>
            </div>

            <div className="relative aspect-[4/3]">
              <PixelMapArt className="absolute inset-0 h-full w-full text-ink" />

              <span className="label absolute top-[82%] left-[26%] text-[0.55rem] text-ink/45">
                Jl. Srikaya
              </span>
              <span className="label absolute top-[26%] left-[46%] text-[0.55rem] text-ink/45">
                Bareng
              </span>

              <div className="absolute top-[27.8%] left-[80%] -translate-x-1/2 -translate-y-full">
                <PixelIcon name="pin" className="flicker h-7 w-7 text-terra-ink" />
              </div>
              <span className="label absolute top-[13%] left-[62%] text-[0.55rem] text-terra-ink">
                Di sini
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-ink/20 px-4 py-3">
              <span className="label text-ink/60">Jl. Srikaya No. 5</span>
              <span className="label text-ink/60">Bareng, Klojen</span>
            </div>
          </div>

          <p className="label mt-4 text-ink/55">
            Peta bergaya — bukan skala sebenarnya.
          </p>
        </div>
      </div>
    </section>
  );
}
