import Image from "next/image";

import { cafe } from "@/lib/menu";

const pillars = [
  {
    n: "01",
    title: "Indoor smoking area",
    body: "Rokok boleh dinikmati di dalam ruangan. Fitur ini jarang ada di coffee shop Malang, dan sudah ada sejak awal buka.",
    icon: (
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="h-6 w-6"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M3 15h13v3H3z" />
        <path d="M18.5 15h2.5v3h-2.5" />
        <path d="M18 12.5c1.4-1 .6-2.4 0-3" />
        <path d="M15.5 12.5c1.6-1.3.8-3 0-4.2" />
      </svg>
    ),
  },
  {
    n: "02",
    title: "Nyaman buat kerja",
    body: "Colokan banyak, cahaya pas buat layar, dan suasananya tidak ribut. Bawa laptop, duduk berjam-jam juga dipersilakan.",
    icon: (
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="h-6 w-6"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M9 3v5M15 3v5" />
        <path d="M7 8h10v3a5 5 0 0 1-10 0V8z" />
        <path d="M12 16v5" />
      </svg>
    ),
  },
  {
    n: "03",
    title: "Buka sampai dini hari",
    body: "Setiap hari dari jam 10 pagi sampai jam 1 malam. Kapan pun mau mampir, kami pasti buka.",
    icon: (
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="h-6 w-6"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <circle cx="12" cy="12" r="8.5" />
        <path d="M12 7.5V12l3 2" />
      </svg>
    ),
  },
];

export default function About() {
  return (
    <section id="tentang" className="bg-paper py-24 lg:py-32">
      <div className="mx-auto grid max-w-[1440px] gap-16 px-5 sm:px-8 lg:grid-cols-12 lg:gap-14 lg:px-14">
        {/* kiri: cerita */}
        <div className="lg:col-span-6 lg:pr-10">
          <p data-reveal className="eyebrow text-terra-ink">
            Tentang Seasons
          </p>
          <h2
            data-reveal
            className="display mt-5 text-[clamp(2.1rem,5vw,3.5rem)] text-ink"
          >
            Mampir kapan aja,{" "}
            <span className="swoosh italic">duduk seenaknya.</span>
          </h2>
          <p
            data-reveal
            className="mt-7 max-w-[52ch] text-[0.98rem] leading-[1.9] text-ink/75"
          >
            Pagi sebelum hari mulai ramai, sore sambil buka laptop, atau malam
            yang belum mau pulang — di sini semuanya bisa. Kami sediakan tempat
            yang tenang, kopi yang enak, dan makanan yang mengenyangkan.
          </p>
          <blockquote
            data-reveal
            className="mt-8 border-l-2 border-terra pl-6 text-[1.3rem] leading-snug font-light text-ink italic"
          >
            “{cafe.tagline}”
          </blockquote>

          <figure
            data-reveal
            className="relative mt-12 hidden max-w-[430px] overflow-hidden rounded-2xl bg-cream-deep lg:block"
          >
            <div className="aspect-[4/5] w-full">
              <Image
                src="/about/corner.jpg"
                alt="Sudut meja Seasons: semangkuk nasi, minuman, dan dessert tersaji berdampingan"
                width={1067}
                height={1600}
                sizes="(max-width: 1024px) 80vw, 430px"
                className="h-full w-full object-cover"
                data-parallax="6"
              />
            </div>
            <figcaption className="eyebrow absolute bottom-4 left-4 rounded-full bg-paper/95 px-4 py-2 text-ink">
              Satu meja, banyak cerita
            </figcaption>
          </figure>
        </div>

        {/* kanan: pembeda */}
        <div id="fasilitas" className="lg:col-span-6 lg:pt-16">
          <p data-reveal className="eyebrow text-ink/70">
            Kenapa orang betah
          </p>

          <ul data-reveal-group className="mt-8">
            {pillars.map((p) => (
              <li
                key={p.n}
                className="group grid grid-cols-[auto_1fr] gap-x-6 gap-y-3 border-t border-ink/15 py-8 first:border-t-0 first:pt-0"
              >
                <span className="mt-1 flex h-12 w-12 items-center justify-center rounded-full border border-ink/25 text-ink transition-colors duration-300 group-hover:border-terra-ink group-hover:bg-terra/20">
                  {p.icon}
                </span>
                <div>
                  <div className="flex items-baseline gap-3">
                    <span className="eyebrow text-terra-ink">{p.n}</span>
                    <h3 className="display text-[1.7rem] text-ink">
                      {p.title}
                    </h3>
                  </div>
                  <p className="mt-2 max-w-[46ch] text-[0.93rem] leading-[1.8] text-ink/75">
                    {p.body}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
