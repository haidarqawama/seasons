"use client";

import { useState } from "react";

import { menuTabs, priceRange, rupiah, type MenuItem } from "@/lib/menu";

function BestMark() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-3 w-3 shrink-0 text-terra-ink"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 3.5l2.35 5.4 5.85.52-4.42 3.86 1.3 5.72L12 15.9l-5.08 3.1 1.3-5.72L3.8 9.42l5.85-.52L12 3.5z" />
    </svg>
  );
}

function Row({ item }: { item: MenuItem }) {
  return (
    <li className="flex flex-wrap items-baseline py-3.5">
      <span className="flex items-center gap-2">
        <span className="text-[0.98rem] font-medium text-ink">{item.name}</span>
        {item.best && (
          <span className="flex items-center gap-1" title="Best seller">
            <BestMark />
            <span className="sr-only">(best seller)</span>
          </span>
        )}
      </span>
      <span aria-hidden="true" className="leader" />
      <span className="price shrink-0 text-[0.95rem] text-ink/85">
        {rupiah(item.price)}
      </span>
      {item.note && (
        <span className="basis-full pt-0.5 text-[0.8rem] text-ink/70 italic">
          {item.note}
        </span>
      )}
    </li>
  );
}

export default function FullMenu() {
  const [active, setActive] = useState(menuTabs[0].id);
  const current = menuTabs.find((t) => t.id === active) ?? menuTabs[0];

  return (
    <section id="menu" className="bg-sage-soft py-24 lg:py-32">
      <div className="mx-auto max-w-[1180px] px-5 sm:px-8">
        <div className="text-center">
          <p data-reveal className="eyebrow text-terra-ink">
            Daftar lengkap
          </p>
          <h2
            data-reveal
            className="display mx-auto mt-5 max-w-[18ch] text-[clamp(2.1rem,5vw,3.5rem)] text-ink"
          >
            Semua ada, <span className="swoosh italic">tinggal pilih</span>
          </h2>
          <p
            data-reveal
            className="mx-auto mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[0.8rem] font-medium tracking-[0.06em] text-ink/75"
          >
            <span>{priceRange.drinks}</span>
            <span aria-hidden="true" className="hidden h-3 w-px bg-ink/30 sm:block" />
            <span>{priceRange.food}</span>
            <span aria-hidden="true" className="hidden h-3 w-px bg-ink/30 sm:block" />
            <span>{priceRange.breakfast}</span>
          </p>
        </div>

        {/* tab */}
        <div
          data-reveal
          role="tablist"
          aria-label="Kategori menu"
          className="mt-12 flex flex-wrap justify-center gap-2.5 sm:gap-3"
        >
          {menuTabs.map((tab) => {
            const isActive = tab.id === active;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                id={`tab-${tab.id}`}
                aria-selected={isActive}
                aria-controls={`panel-${tab.id}`}
                onClick={() => setActive(tab.id)}
                className={`cursor-pointer rounded-full px-6 py-3 text-[0.72rem] font-semibold tracking-[0.12em] uppercase transition-colors duration-200 ${
                  isActive
                    ? "btn-solid bg-ink text-cream"
                    : "border border-ink/25 text-ink/80 hover:border-ink/60 hover:text-ink"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* panel */}
        <div
          key={current.id}
          role="tabpanel"
          id={`panel-${current.id}`}
          aria-labelledby={`tab-${current.id}`}
          className="panel-in mt-12 rounded-3xl border border-ink/8 bg-paper p-6 shadow-[0_24px_60px_-45px_rgba(2,50,50,0.4)] sm:p-10 lg:p-12"
        >
          <div className="grid gap-x-16 gap-y-10 md:grid-cols-2">
            {current.groups.map((group) => (
              <div key={group.label}>
                <h3 className="eyebrow border-b border-ink/20 pb-3 text-terra-ink">
                  {group.label}
                </h3>
                <ul className="divide-y divide-ink/10">
                  {group.items.map((item) => (
                    <Row key={item.name} item={item} />
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <p data-reveal className="mt-8 text-center text-[0.85rem] text-ink/70 italic">
          Bingung pilih? Intip buku menu lengkap dan update harian di Instagram{" "}
          <a
            href="https://www.instagram.com/seasonsmalang"
            target="_blank"
            rel="noopener noreferrer"
            className="link-terra cursor-pointer font-semibold text-ink underline decoration-terra underline-offset-4"
          >
            @seasonsmalang
          </a>
          .
        </p>
      </div>
    </section>
  );
}
