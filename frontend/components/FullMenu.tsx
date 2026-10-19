"use client";

import { useState } from "react";

import { menuTabs, priceRange, rupiah, type MenuItem } from "@/lib/menu";

// Buang kata pengulang di depan (label sudah dicetak terpisah) supaya
// nilai tetap satu baris: "Minuman Rp 20.000 – 28.000" -> "Rp 20.000 – 28.000".
const priceOnly = (value: string) => value.slice(Math.max(0, value.indexOf("Rp")));

const rentangHarga = [
  { no: "01", label: "Minuman", value: priceOnly(priceRange.drinks) },
  { no: "02", label: "Makanan", value: priceOnly(priceRange.food) },
  { no: "03", label: "Breakfast", value: priceOnly(priceRange.breakfast) },
];

/**
 * Nomor item per tab.
 *
 * Nomornya mengikuti urutan item di dalam tab yang sedang dibaca, sama seperti
 * halaman buku pesanan: 01 sampai habis, lalu tab berikutnya mulai lagi.
 * Nomornya tetap untuk item yang sama, jadi tidak ada yang bergeser saat
 * pengunjung berpindah tab.
 */
const nomorItem = new Map<string, Map<string, string>>(
  menuTabs.map((tab) => {
    const perNama = new Map<string, string>();
    let urut = 0;
    for (const group of tab.groups) {
      for (const item of group.items) {
        urut += 1;
        perNama.set(item.name, String(urut).padStart(2, "0"));
      }
    }
    return [tab.id, perNama];
  }),
);

function Baris({ item, no }: { item: MenuItem; no?: string }) {
  return (
    <li className="daftar__baris">
      <span className="daftar__no" aria-hidden="true">
        {no ?? "—"}
      </span>

      <span className="daftar__nama">
        {item.name}
        {item.best && <span className="tanda">Sering dipesan</span>}
      </span>

      <span className="daftar__harga">{rupiah(item.price)}</span>

      {item.note && <span className="daftar__catatan">{item.note}</span>}
    </li>
  );
}

/**
 * Seksi 07 · 21.00 · buku pesanan.
 *
 * Seksi ini paling banyak berubah. Dulu: latar krem telanjang, tab bergaya
 * tombol keras, dan panel putih dengan ikon pixel. Sekarang seluruh daftar
 * duduk di satu lembar kertas; nomor item, harga, dan label teknis memakai
 * IBM Plex Mono; nama item memakai Newsreader.
 */
export default function FullMenu() {
  const [active, setActive] = useState(menuTabs[0].id);
  const current = menuTabs.find((tab) => tab.id === active) ?? menuTabs[0];
  const nomor = nomorItem.get(current.id);

  return (
    <section id="menu" className="seksi relative">
      <div className="shell">
        <div className="sheet reveal">
          <div className="kepala-seksi">
            <p className="eyebrow">Seksi 07 · 21.00 · buku pesanan</p>
            <span className="jam-sisi">21.00</span>
          </div>

          <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-7">
              <h2 className="judul">
                Semua ada, <em>tinggal pilih</em>.
              </h2>

              <p className="body-copy">
                Urut nomor, harga rata kanan, persis halaman buku pesanan yang
                kami pakai di bar. Kalau ada yang tidak tertulis di sini,
                tanyakan langsung saat datang.
              </p>
            </div>

            <div className="lg:col-span-4 lg:col-start-9">
              <dl className="pintu">
                {rentangHarga.map((rentang) => (
                  <div key={rentang.no} className="pintu__row">
                    <dt className="pintu__label">
                      <span className="pintu__no">{rentang.no}</span>
                      {rentang.label}
                    </dt>
                    <dd className="pintu__value harga">{rentang.value}</dd>
                  </div>
                ))}
              </dl>

              <p className="catatan mt-4">
                Harga tiap item ada di daftar bawah, lengkap dengan catatan
                bahannya.
              </p>
            </div>
          </div>

          <div
            role="tablist"
            aria-label="Kategori menu"
            className="mt-10 flex flex-wrap gap-2.5"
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
                  className="tab"
                >
                  <span className="tab__titik" aria-hidden="true" />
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
            className="buku buku__masuk"
          >
            <div className="grid gap-x-16 gap-y-10 md:grid-cols-2">
              {current.groups.map((group) => (
                <div key={group.label}>
                  <h3 className="grup-label">{group.label}</h3>

                  <ul className="daftar">
                    {group.items.map((item) => (
                      <Baris
                        key={item.name}
                        item={item}
                        no={nomor?.get(item.name)}
                      />
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>

          <p className="catatan catatan-bergaris">
            Bingung pilih? Buku menu lengkap dan update harian ada di Instagram{" "}
            <a
              className="tautan-kertas"
              href="https://www.instagram.com/seasonsmalang"
              target="_blank"
              rel="noopener noreferrer"
            >
              @seasonsmalang
            </a>
            .
          </p>
        </div>
      </div>
    </section>
  );
}
