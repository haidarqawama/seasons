"use client";

import { useState } from "react";

import { PixelIcon } from "@/components/PixelIcons";
import { menuTabs, priceRange, rupiah, type MenuItem } from "@/lib/menu";

// Buang kata pengulang di depan (label sudah dicetak terpisah) supaya
// nilai tetap satu baris: "Minuman Rp 20.000 – 28.000" -> "Rp 20.000 – 28.000".
const priceOnly = (value: string) => value.slice(Math.max(0, value.indexOf("Rp")));

const rangeStrip = [
  { label: "Minuman", value: priceOnly(priceRange.drinks) },
  { label: "Makanan", value: priceOnly(priceRange.food) },
  { label: "Breakfast", value: priceOnly(priceRange.breakfast) },
];

function Row({ item }: { item: MenuItem }) {
  return (
    <li className="flex flex-wrap items-baseline py-3.5">
      <span className="flex items-center gap-2">
        <span className="text-[0.95rem] font-medium text-ink">
          {item.name}
        </span>
        {item.best && (
          <span className="flex items-center gap-1" title="Best seller">
            <PixelIcon
              name="best"
              className="h-3 w-3 shrink-0 text-terra-ink"
            />
            <span className="sr-only">(best seller)</span>
          </span>
        )}
      </span>
      <span aria-hidden="true" className="leader" />
      <span className="metric shrink-0 text-ink/80">{rupiah(item.price)}</span>
      {item.note && (
        <span className="basis-full pt-0.5 text-[0.8rem] text-ink/65 italic">
          {item.note}
        </span>
      )}
    </li>
  );
}

export default function FullMenu() {
  const [active, setActive] = useState(menuTabs[0].id);
  const current = menuTabs.find((tab) => tab.id === active) ?? menuTabs[0];

  return (
    <section
      id="menu"
      className="relative overflow-hidden bg-cream py-20 lg:py-28"
    >
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-14">
        <div className="grid gap-x-10 gap-y-8 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <p data-reveal className="label text-terra-ink">
              Daftar lengkap
            </p>
            <h2
              data-reveal
              className="font-pixel mt-6 max-w-[22ch] text-[clamp(1.5rem,3.2vw,2.4rem)] leading-[1.25] text-ink"
            >
              Semua ada, tinggal pilih
            </h2>
          </div>

          <ul
            data-reveal
            className="grid gap-x-8 gap-y-6 sm:grid-cols-3 lg:col-span-5 lg:col-start-8 lg:self-end"
          >
            {rangeStrip.map((range) => (
              <li key={range.label} className="border-t border-ink/25 pt-4">
                <p className="label text-ink/60">{range.label}</p>
                <p className="metric mt-2 text-ink/85">{range.value}</p>
              </li>
            ))}
          </ul>
        </div>

        <div
          data-reveal
          role="tablist"
          aria-label="Kategori menu"
          className="mt-14 flex flex-wrap gap-2.5"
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
                className={`label flex cursor-pointer items-center gap-3 border px-5 py-4 transition-colors duration-200 ${
                  isActive
                    ? "border-ink bg-ink text-cream"
                    : "border-ink/25 text-ink/75 hover:border-ink/60 hover:text-ink"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`h-2 w-2 ${isActive ? "bg-terra" : "bg-ink/25"}`}
                />
                {tab.label}
              </button>
            );
          })}
        </div>

        <div
          key={current.id}
          role="tabpanel"
          id={`panel-${current.id}`}
          aria-labelledby={`tab-${current.id}`}
          className="panel-in relative mt-10 border border-ink/20 bg-paper p-6 sm:p-10 lg:p-12"
        >
          <div className="grid gap-x-16 gap-y-10 md:grid-cols-2">
            {current.groups.map((group) => (
              <div key={group.label}>
                <h3 className="label border-b border-ink/20 pb-3 text-terra-ink">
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

        <p
          data-reveal
          className="mt-10 flex flex-wrap items-center gap-x-3 gap-y-2 text-[0.88rem] text-ink/70"
        >
          <PixelIcon name="bean" className="h-4 w-4 text-terra-ink" />
          Bingung pilih? Buku menu lengkap dan update harian ada di Instagram{" "}
          <a
            href="https://www.instagram.com/seasonsmalang"
            target="_blank"
            rel="noopener noreferrer"
            className="sweep cursor-pointer font-semibold text-ink"
          >
            @seasonsmalang
          </a>
          .
        </p>
      </div>
    </section>
  );
}
