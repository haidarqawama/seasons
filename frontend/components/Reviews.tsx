import { PixelIcon } from "@/components/PixelIcons";
import { reviews } from "@/lib/menu";

export default function Reviews() {
  return (
    <section
      id="ulasan"
      className="relative overflow-hidden bg-sage-soft py-20 lg:py-28"
    >
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-14">
        <div className="grid gap-x-10 gap-y-6 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p data-reveal className="label text-terra-ink">
              Ulasan
            </p>
            <h2
              data-reveal
              className="font-pixel mt-6 max-w-[18ch] text-[clamp(1.5rem,3.2vw,2.4rem)] leading-[1.25] text-ink"
            >
              Kata yang udah mampir
            </h2>
          </div>
          <p
            data-reveal
            className="self-end text-[0.98rem] leading-[1.8] text-ink/70 lg:col-span-5 lg:col-start-8"
          >
            Dicatat apa adanya, tanpa dipilih-pilih. Tiga yang paling sering
            disebut.
          </p>
        </div>

        <ul data-reveal-group className="mt-14 grid gap-y-10 md:grid-cols-3">
          {reviews.map((review, i) => (
            <li
              key={review.quote}
              className={`border-t border-ink/25 pt-7 md:px-8 ${
                i === 0 ? "md:pl-0" : "md:border-l md:border-ink/25"
              } ${i === reviews.length - 1 ? "md:pr-0" : ""}`}
            >
              <div className="flex items-center justify-between gap-4">
                <PixelIcon
                  name="sparkle"
                  className="h-4 w-4 text-terra-ink"
                />
                <span className="label text-ink/55">
                  0{i + 1}
                </span>
              </div>

              <blockquote className="mt-6 text-[1.05rem] leading-[1.65] text-ink">
                {review.quote}
              </blockquote>

              <p className="label mt-6 text-ink/65">{review.meta}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
