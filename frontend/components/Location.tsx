import { DoodleClock, DoodlePin, Tape } from "@/components/Doodles";
import { cafe } from "@/lib/menu";

/** Peta bergaya coretan tangan — tanpa embed eksternal, mengarah ke Google Maps. */
function MapCard() {
  return (
    <div className="relative">
      <Tape className="-top-3 left-12 -rotate-[6deg]" />
      <Tape className="-top-3 right-10 rotate-[5deg]" />

      <div className="card-hand grain relative overflow-hidden border-[1.5px] border-ink/12 bg-paper p-8 lg:p-10">
        <svg
          aria-hidden="true"
          viewBox="0 0 400 300"
          preserveAspectRatio="none"
          className="absolute inset-0 h-full w-full"
          fill="none"
        >
          <g
            stroke="#023232"
            strokeWidth="1"
            opacity="0.15"
            strokeLinecap="round"
          >
            <path d="M-10 62c120-16 262-22 420-16" />
            <path d="M-10 148c132 9 268 6 420-3" />
            <path d="M-10 238c132-11 268-15 420-8" />
            <path d="M72 -10c-8 112-14 212-20 320" />
            <path d="M182 -10c8 112 12 212 8 320" />
            <path d="M302 -10c-8 112-10 212-6 320" />
          </g>
          <g
            stroke="#C58D7D"
            strokeWidth="2.6"
            opacity="0.9"
            strokeLinecap="round"
          >
            <path d="M-10 152c68-7 122-11 170-13 12 30 17 60 20 92 70-7 150-17 230-15" />
            <path d="M186-10c-2 50-4 100-6 148" />
          </g>
          <circle cx="190" cy="140" r="32" fill="#C58D7D" opacity="0.18" />
        </svg>

        {/* tanda "di sini" bergaya tulisan tangan */}
        <div className="pointer-events-none absolute top-[26%] left-[54%] hidden items-start gap-1 sm:flex">
          <span className="hand rotate-[4deg] text-[1.2rem] text-terra-ink">
            di sini!
          </span>
          <DoodlePin className="h-5 w-5 -scale-x-100 text-terra-ink" />
        </div>
        <DoodlePin
          data-doodle
          className="floaty pointer-events-none absolute top-[38%] left-[44%] h-8 w-8 text-terra-ink"
        />

        <div className="relative">
          <span className="sticker inline-flex items-center gap-2 rotate-[-2deg] bg-terra px-4 py-2 text-[0.62rem] font-semibold tracking-[0.14em] text-ink uppercase">
            <DoodlePin className="h-4 w-4" />
            Klojen, Malang
          </span>

          <p className="display mt-8 text-[2rem] text-ink not-italic">
            {cafe.name}
          </p>
          <address className="mt-4 text-[0.95rem] leading-[1.9] text-ink/80 not-italic">
            {cafe.addressLines.map((line) => (
              <span key={line} className="block">
                {line}
              </span>
            ))}
          </address>
          <p className="hand mt-3 text-[1.2rem] text-ink/70">
            {cafe.landmark}
          </p>

          <div className="mt-8 flex items-center gap-3 border-t border-ink/15 pt-6">
            <span className="relative flex h-2 w-2" aria-hidden="true">
              <span className="live-dot absolute inset-0 rounded-full bg-terra-deep" />
            </span>
            <p className="text-[0.85rem] font-medium text-ink/80">
              {cafe.hours}
            </p>
          </div>

          <a
            href={cafe.maps}
            target="_blank"
            rel="noopener noreferrer"
            className="sweep mt-6 inline-flex cursor-pointer items-center gap-2 text-[0.75rem] font-semibold tracking-[0.14em] text-terra-ink uppercase"
          >
            Lihat di Google Maps
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="h-4 w-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M6.8 17.2c3.4-3.5 6.9-6.9 10.4-10.3" />
              <path d="M9.2 6.6c2.7.1 5.1.2 8.1.4-.1 2.8-.2 5.1-.4 7.9" />
            </svg>
          </a>
        </div>
      </div>
    </div>
  );
}

export default function Location() {
  return (
    <section id="lokasi" className="grain relative bg-paper py-24 lg:py-32">
      <div className="mx-auto grid max-w-[1180px] gap-12 px-5 sm:px-8 lg:grid-cols-2 lg:gap-16">
        <div>
          <p data-reveal className="eyebrow text-terra-ink">
            Lokasi & jam
          </p>
          <h2
            data-reveal
            className="display mt-5 text-[clamp(2.1rem,5vw,3.5rem)] text-ink"
          >
            Mampir <span className="swoosh italic">kapan aja</span>
          </h2>

          <dl data-reveal className="mt-10 space-y-7">
            <div className="flex gap-4">
              <span className="mt-0.5 text-ink/70">
                <DoodlePin className="h-6 w-6" />
              </span>
              <div>
                <dt className="eyebrow text-ink/70">Alamat</dt>
                <dd className="mt-2 text-[0.98rem] leading-[1.85] text-ink/85">
                  {cafe.addressLines.join(", ")}
                  <span className="hand mt-1 block text-[1.18rem] text-ink/70">
                    {cafe.landmark}
                  </span>
                </dd>
              </div>
            </div>

            <div className="flex gap-4">
              <span className="mt-0.5 text-ink/70">
                <DoodleClock className="h-6 w-6" />
              </span>
              <div>
                <dt className="eyebrow text-ink/70">Jam buka</dt>
                <dd className="mt-2 text-[0.98rem] text-ink/85">
                  {cafe.hours}
                </dd>
              </div>
            </div>
          </dl>

          <div data-reveal className="mt-11 flex flex-wrap gap-3">
            <a
              href={cafe.grabfood}
              target="_blank"
              rel="noopener noreferrer"
              data-magnetic
              className="btn-solid pill-hand cursor-pointer bg-terra px-8 py-4 text-[0.74rem] font-semibold tracking-[0.14em] text-ink uppercase transition-colors duration-200 hover:bg-terra-deep"
            >
              Pesan via GrabFood
            </a>
            <a
              href={cafe.instagram}
              target="_blank"
              rel="noopener noreferrer"
              className="pill-hand cursor-pointer border-[1.5px] border-ink/35 px-8 py-4 text-[0.74rem] font-medium tracking-[0.14em] text-ink uppercase transition-colors duration-200 hover:border-ink hover:bg-ink/5"
            >
              Tanya via DM
            </a>
            <a
              href={cafe.maps}
              target="_blank"
              rel="noopener noreferrer"
              className="pill-hand cursor-pointer border-[1.5px] border-ink/35 px-8 py-4 text-[0.74rem] font-medium tracking-[0.14em] text-ink uppercase transition-colors duration-200 hover:border-ink hover:bg-ink/5"
            >
              Buka rute
            </a>
          </div>
        </div>

        <div data-reveal>
          <MapCard />
        </div>
      </div>
    </section>
  );
}
