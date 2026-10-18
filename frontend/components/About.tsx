import Image from "next/image";

import {
  DoodleCigarette,
  DoodleLeaf,
  DoodleLaptop,
  DoodleMoon,
  DoodleSquiggle,
  HandDivider,
  Tape,
} from "@/components/Doodles";
import { cafe } from "@/lib/menu";

const pillars = [
  {
    n: "01",
    title: "Indoor smoking area",
    body: "Rokok boleh dinikmati di dalam ruangan. Fitur ini jarang ada di coffee shop Malang, dan sudah ada sejak awal buka.",
    icon: <DoodleCigarette className="h-7 w-7" />,
  },
  {
    n: "02",
    title: "Nyaman buat kerja",
    body: "Colokan banyak, cahaya pas buat layar, dan suasananya tidak ribut. Bawa laptop, duduk berjam-jam juga dipersilakan.",
    icon: <DoodleLaptop className="h-7 w-7" />,
  },
  {
    n: "03",
    title: "Buka sampai dini hari",
    body: "Setiap hari dari jam 10 pagi sampai jam 1 malam. Kapan pun mau mampir, kami pasti buka.",
    icon: <DoodleMoon className="h-7 w-7" />,
  },
];

export default function About() {
  return (
    <section id="tentang" className="grain relative overflow-hidden bg-paper py-24 lg:py-32">
      <div className="relative mx-auto grid max-w-[1440px] gap-16 px-5 sm:px-8 lg:grid-cols-12 lg:gap-14 lg:px-14">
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

          {/* catatan tempel berisi tagline */}
          <div data-reveal className="relative mt-10 max-w-[30rem]">
            <Tape className="-top-3 left-8 -rotate-[6deg]" />
            <blockquote className="sticky-note relative -rotate-[0.8deg] px-7 py-6 text-[1.3rem] leading-snug font-light text-ink italic">
              “{cafe.tagline}”
            </blockquote>
          </div>

          <figure
            data-reveal
            className="relative mt-14 hidden max-w-[430px] lg:block"
          >
            <Tape className="-top-3 left-10 -rotate-[6deg]" />
            <Tape className="-top-2 right-8 rotate-[5deg]" />
            <div className="photo-hand rotate-[1.2deg] p-2 pb-4">
              <div className="aspect-[4/5] w-full overflow-hidden rounded-[0.2rem] bg-cream-deep">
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
              <figcaption className="hand rotate-[-1deg] pt-2 text-center text-[1.15rem] text-ink/75">
                Satu meja, banyak cerita
              </figcaption>
            </div>
          </figure>
        </div>

        {/* kanan: pembeda */}
        <div id="fasilitas" className="lg:col-span-6 lg:pt-16">
          <p data-reveal className="eyebrow text-ink/70">
            Kenapa orang betah
            <DoodleLeaf
              aria-hidden="true"
              className="ml-2 inline-block h-4 w-4 -rotate-12 align-[-2px] text-leaf"
            />
          </p>
          <p
            data-reveal
            className="hand mt-3 rotate-[-1.5deg] text-[1.35rem] text-terra-ink"
          >
            tiga alasan yang paling sering disebut
          </p>

          <ul data-reveal-group className="mt-8">
            {pillars.map((p, i) => (
              <li
                key={p.n}
                className="group grid grid-cols-[auto_1fr] gap-x-6 gap-y-3 py-8 first:pt-0"
              >
                {i > 0 && (
                  <DoodleSquiggle
                    aria-hidden="true"
                    className="col-span-2 mb-6 h-3 w-full text-ink/20"
                  />
                )}
                <span className="card-hand mt-1 flex h-14 w-14 items-center justify-center border-[1.5px] border-ink/25 text-ink transition-colors duration-300 group-hover:border-terra-ink group-hover:bg-terra/20">
                  {p.icon}
                </span>
                <div>
                  <div className="flex items-baseline gap-3">
                    <span className="hand text-[1.15rem] text-terra-ink">
                      {p.n}
                    </span>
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

      <div className="relative mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-14">
        <HandDivider className="mt-16" />
      </div>
    </section>
  );
}
