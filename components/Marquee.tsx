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

function Star() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-4 w-4 shrink-0 text-ink/70"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 3.5l2.35 5.4 5.85.52-4.42 3.86 1.3 5.72L12 15.9l-5.08 3.1 1.3-5.72L3.8 9.42l5.85-.52L12 3.5z" />
    </svg>
  );
}

export default function Marquee() {
  const row = [...items, ...items];

  return (
    <div className="grain relative overflow-hidden bg-terra py-5 text-ink">
      <div className="flex w-max" id="marquee-track" aria-hidden="true">
        {row.map((label, i) => (
          <div key={`${label}-${i}`} className="flex items-center">
            <span className="display px-6 text-[clamp(1.6rem,3.6vw,2.6rem)] whitespace-nowrap italic">
              {label}
            </span>
            <Star />
          </div>
        ))}
      </div>

      <p className="sr-only">
        Andalan Seasons: Gepecano, Kosu OG, Spaghetti Carbonara, Mont Blanc,
        Salted Egg Chicken Rice, Rona Muda, Berrycano, dan Earthy Matcha.
      </p>
    </div>
  );
}
