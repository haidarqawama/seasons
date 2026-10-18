import {
  DoodleBean,
  DoodleCup,
  DoodleLeaf,
  DoodleSpark,
  DoodleStar,
} from "@/components/Doodles";

const items = [
  "Gepecano",
  "Kosu OG",
  "Spaghetti Carbonara",
  "Mont Blanc",
  "Salted Egg Chicken Rice",
  "Rona Muda",
  "Berrycano",
  "Earthy Matcha",
];

/** Doodle kecil yang diselipkan di antara nama menu, bergantian. */
const marks = [DoodleStar, DoodleBean, DoodleLeaf, DoodleCup, DoodleSpark];

export default function Marquee() {
  const row = [...items, ...items];

  return (
    <div className="grain relative overflow-hidden bg-terra py-5 text-ink">
      <div className="flex w-max items-center" id="marquee-track" aria-hidden="true">
        {row.map((label, i) => {
          const Mark = marks[i % marks.length];
          return (
            <div key={`${label}-${i}`} className="flex items-center">
              <span className="display px-6 text-[clamp(1.6rem,3.6vw,2.6rem)] whitespace-nowrap italic">
                {label}
              </span>
              <Mark className="h-4 w-4 shrink-0 text-ink/70" />
            </div>
          );
        })}
      </div>

      <p className="sr-only">
        Andalan Seasons: Gepecano, Kosu OG, Spaghetti Carbonara, Mont Blanc,
        Salted Egg Chicken Rice, Rona Muda, Berrycano, dan Earthy Matcha.
      </p>
    </div>
  );
}
