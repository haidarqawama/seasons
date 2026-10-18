import { PixelIcon, type IconName } from "@/components/PixelIcons";
import { cafe } from "@/lib/menu";

const pillars: Array<{
  n: string;
  title: string;
  body: string;
  icon: IconName;
}> = [
  {
    n: "01",
    title: "Indoor smoking area",
    body: "Rokok boleh dinikmati di dalam ruangan. Fitur ini jarang ada di coffee shop Malang, dan sudah ada sejak awal buka.",
    icon: "smoke",
  },
  {
    n: "02",
    title: "Nyaman buat kerja",
    body: "Colokan banyak, cahaya pas buat layar, dan suasananya tidak ribut. Bawa laptop, duduk berjam-jam juga dipersilakan.",
    icon: "laptop",
  },
  {
    n: "03",
    title: "Buka sampai dini hari",
    body: "Setiap hari dari jam 10 pagi sampai jam 1 malam. Kapan pun mau mampir, kami pasti buka.",
    icon: "moon",
  },
];

export default function About() {
  return (
    <section
      id="fasilitas"
      className="on-ink col-lines relative overflow-hidden bg-ink py-20 text-cream lg:py-28"
    >
      <div className="relative z-10 mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-14">
        <div className="grid gap-x-10 gap-y-10 lg:grid-cols-12">
          <p data-reveal className="label text-terra lg:col-span-3">
            Kenapa orang betah
          </p>

          <p
            data-reveal
            className="text-[clamp(1.25rem,2.6vw,1.9rem)] leading-[1.45] text-cream/90 lg:col-span-8 lg:col-start-5"
          >
            Mampir kapan aja, duduk seenaknya. Tempatnya tenang, kopinya enak,
            dan makanannya mengenyangkan — buat kerja, ngobrol, atau sekadar
            pulang lebih lambat dari biasanya.
          </p>
        </div>

        <p
          data-reveal
          className="label mt-10 flex items-center gap-3 text-cream/70 lg:mt-14"
        >
          <PixelIcon name="leaf" className="h-4 w-4 text-sage" />
          “{cafe.tagline}”
        </p>

        <ul
          data-reveal-group
          className="mt-14 grid gap-x-10 gap-y-12 md:grid-cols-3 lg:mt-20"
        >
          {pillars.map((pillar) => (
            <li key={pillar.n} className="border-t border-cream/25 pt-7">
              <PixelIcon
                name={pillar.icon}
                className="h-8 w-8 text-terra"
              />
              <p className="label mt-7 text-cream/60">{pillar.n}</p>
              <h3 className="font-pixel mt-3 text-[1.05rem] leading-[1.4] text-cream">
                {pillar.title}
              </h3>
              <p className="mt-4 max-w-[42ch] text-[0.9rem] leading-[1.8] text-cream/70">
                {pillar.body}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
