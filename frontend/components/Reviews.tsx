import { DoodleQuote, Tape } from "@/components/Doodles";
import { reviews } from "@/lib/menu";

const tilts = ["-rotate-[1.2deg]", "rotate-[1deg]", "-rotate-[0.6deg]"];
const tapeAngles = ["-rotate-[7deg]", "rotate-[6deg]", "-rotate-[4deg]"];

export default function Reviews() {
  return (
    <section
      id="ulasan"
      className="grain relative overflow-hidden bg-cream py-24 lg:py-32"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/3 left-1/2 h-[380px] w-[560px] -translate-x-1/2 rounded-full bg-terra/15 blur-[140px]"
      />

      <div className="relative mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-14">
        <div className="max-w-[46ch]">
          <p data-reveal className="eyebrow text-terra-ink">
            Ulasan
          </p>
          <h2
            data-reveal
            className="display mt-5 text-[clamp(2.1rem,5vw,3.5rem)] text-ink"
          >
            Kata mereka yang <span className="swoosh italic">udah mampir</span>
          </h2>
          <p
            data-reveal
            className="hand mt-4 rotate-[-1.5deg] text-[1.3rem] text-terra-ink"
          >
            dicatat apa adanya
          </p>
        </div>

        <div
          data-reveal-group
          className="mt-16 grid gap-7 md:grid-cols-3 lg:gap-9"
        >
          {reviews.map((r, i) => (
            <figure key={r.quote} className="relative">
              <Tape
                className={`-top-3 left-1/2 ${tapeAngles[i % tapeAngles.length]}`}
              />
              <div
                className={`sticky-note flex h-full flex-col justify-between px-7 py-7 lg:px-8 ${
                  tilts[i % tilts.length]
                }`}
              >
                <DoodleQuote className="h-7 w-7 text-terra" />
                <blockquote className="mt-5 text-[1.22rem] leading-[1.55] font-light text-ink/90 italic">
                  {r.quote}
                </blockquote>
                <figcaption className="hand mt-7 text-[1.15rem] text-ink/75">
                  {r.meta}
                </figcaption>
              </div>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
