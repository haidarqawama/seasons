import { PixelIcon } from "@/components/PixelIcons";

export default function Statement() {
  return (
    <section
      id="tentang"
      className="relative overflow-hidden bg-paper pt-20 lg:pt-28"
    >
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-14">
        <div className="grid gap-x-10 gap-y-8 lg:grid-cols-12">
          <p data-reveal className="label text-terra-ink lg:col-span-3">
            Apa yang bikin beda?
          </p>

          <p
            data-reveal
            className="flex gap-4 text-[1rem] leading-[1.8] text-ink/75 lg:col-span-7 lg:col-start-6"
          >
            <PixelIcon
              name="sparkle"
              className="mt-1.5 h-4 w-4 shrink-0 text-terra-ink"
            />
            <span>
              <strong className="font-semibold text-ink">
                Seasons Coffee Malang
              </strong>{" "}
              adalah tempat ngopi di Bareng, Klojen. Kopinya diracik satu-satu,
              makanannya dimasak setelah dipesan, dan ruangannya sengaja dibuat
              betah buat duduk lama — dari pagi sampai lewat tengah malam.
            </span>
          </p>
        </div>
      </div>

      {/* type raksasa yang terpotong tepi kanvas */}
      <div
        data-reveal
        className="mt-16 overflow-hidden sm:mt-20 lg:mt-24"
      >
        <h2 className="font-pixel -mb-[0.08em] text-[max(3rem,21vw)] leading-[0.96] text-ink">
          <span className="sr-only">Seasons Coffee</span>
          <span
            aria-hidden="true"
            className="-ml-[1vw] block whitespace-nowrap"
          >
            SEASONS
          </span>
          <span
            aria-hidden="true"
            className="dither-lg -ml-[5vw] block whitespace-nowrap text-terra-ink"
          >
            COFFEE
          </span>
        </h2>
      </div>
    </section>
  );
}
