import { cafe } from "@/lib/menu";

function PinIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-5 w-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 21s6.5-5.6 6.5-10.2A6.5 6.5 0 0 0 5.5 10.8C5.5 15.4 12 21 12 21z" />
      <circle cx="12" cy="10.5" r="2.4" />
    </svg>
  );
}

function ClockIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-5 w-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </svg>
  );
}

/** Peta bergaya — tanpa embed eksternal, mengarah ke Google Maps. */
function MapCard() {
  return (
    <div className="grain relative overflow-hidden rounded-3xl border border-ink/10 bg-paper p-8 lg:p-10">
      <svg
        aria-hidden="true"
        viewBox="0 0 400 300"
        className="absolute inset-0 h-full w-full"
        fill="none"
      >
        <g stroke="#023232" strokeWidth="1" opacity="0.16">
          <path d="M-10 60 L410 40" />
          <path d="M-10 150 L410 130" />
          <path d="M-10 240 L410 225" />
          <path d="M70 -10 L50 310" />
          <path d="M180 -10 L200 310" />
          <path d="M300 -10 L280 310" />
        </g>
        <g stroke="#C58D7D" strokeWidth="2.5" opacity="0.9">
          <path d="M-10 150 L160 142 L180 230 L410 218" />
          <path d="M180 -10 L188 142" />
        </g>
        <circle cx="188" cy="142" r="34" fill="#C58D7D" opacity="0.18" />
      </svg>

      <div className="relative">
        <span className="inline-flex items-center gap-2 rounded-full bg-terra px-4 py-2 text-[0.62rem] font-semibold tracking-[0.14em] text-ink uppercase">
          <PinIcon />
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
        <p className="mt-3 text-[0.85rem] text-ink/70 italic">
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
          className="mt-6 inline-flex cursor-pointer items-center gap-2 text-[0.75rem] font-semibold tracking-[0.14em] text-terra-ink uppercase sweep"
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
            <path d="M7 17L17 7" />
            <path d="M9 7h8v8" />
          </svg>
        </a>
      </div>
    </div>
  );
}

export default function Location() {
  return (
    <section id="lokasi" className="bg-paper py-24 lg:py-32">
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
                <PinIcon />
              </span>
              <div>
                <dt className="eyebrow text-ink/70">Alamat</dt>
                <dd className="mt-2 text-[0.98rem] leading-[1.85] text-ink/85">
                  {cafe.addressLines.join(", ")}
                  <span className="mt-1 block text-ink/70 italic">
                    {cafe.landmark}
                  </span>
                </dd>
              </div>
            </div>

            <div className="flex gap-4">
              <span className="mt-0.5 text-ink/70">
                <ClockIcon />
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
              className="btn-solid cursor-pointer rounded-full bg-terra px-8 py-4 text-[0.74rem] font-semibold tracking-[0.14em] text-ink uppercase transition-colors duration-200 hover:bg-terra-deep"
            >
              Pesan via GrabFood
            </a>
            <a
              href={cafe.instagram}
              target="_blank"
              rel="noopener noreferrer"
              className="cursor-pointer rounded-full border border-ink/35 px-8 py-4 text-[0.74rem] font-medium tracking-[0.14em] text-ink uppercase transition-colors duration-200 hover:border-ink hover:bg-ink/5"
            >
              Tanya via DM
            </a>
            <a
              href={cafe.maps}
              target="_blank"
              rel="noopener noreferrer"
              className="cursor-pointer rounded-full border border-ink/35 px-8 py-4 text-[0.74rem] font-medium tracking-[0.14em] text-ink uppercase transition-colors duration-200 hover:border-ink hover:bg-ink/5"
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
