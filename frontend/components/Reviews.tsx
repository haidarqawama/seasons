import { reviews } from "@/lib/menu";

function QuoteMark() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-7 w-7 text-terra"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M9.5 7c-2.6 1-4 3.2-4 6.4V17h5.4v-5.6H7.6c.1-1.8.9-3 2.4-3.7L9.5 7z" />
      <path d="M18.5 7c-2.6 1-4 3.2-4 6.4V17h5.4v-5.6h-3.3c.1-1.8.9-3 2.4-3.7L18.5 7z" />
    </svg>
  );
}

export default function Reviews() {
  return (
    <section id="ulasan" className="grain relative overflow-hidden bg-cream py-24 lg:py-32">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/3 left-1/2 h-[380px] w-[560px] -translate-x-1/2 rounded-full bg-terra/15 blur-[140px]"
      />

      <div className="relative mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-14">
        <div className="max-w-[34ch]">
          <p data-reveal className="eyebrow text-terra-ink">
            Ulasan
          </p>
          <h2
            data-reveal
            className="display mt-5 text-[clamp(2.1rem,5vw,3.5rem)] text-ink"
          >
            Kata mereka yang <span className="swoosh italic">udah mampir</span>
          </h2>
        </div>

        <div
          data-reveal-group
          className="mt-14 grid gap-5 md:grid-cols-3 lg:gap-6"
        >
          {reviews.map((r) => (
            <figure
              key={r.quote}
              className="flex h-full flex-col justify-between rounded-2xl border border-ink/10 bg-paper p-7 transition-colors duration-300 hover:border-terra lg:p-8"
            >
              <QuoteMark />
              <blockquote className="mt-5 text-[1.24rem] leading-[1.55] font-light text-ink/90 italic">
                {r.quote}
              </blockquote>
              <figcaption className="eyebrow mt-7 text-ink/70">
                {r.meta}
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
