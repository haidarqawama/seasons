import type { Metadata } from "next";
import type { CSSProperties } from "react";

import { cafe, menuTabs, priceRange, rupiah } from "@/lib/menu";

import Dial, { HoursArc } from "./Dial";
import InstrumenRig from "./InstrumenRig";
import { FASE } from "./arc";

import "./instrumen.css";

export const metadata: Metadata = {
  title: "Seasons Coffee Malang — Instrumen",
  description:
    "Varian instrumen: busur 10.00 → 01.00 sebagai dial yang berputar mengikuti scroll. Jam buka, alamat, dan menu tetap sama seperti halaman utama.",
};

/* ------------------------------------------------------------------ menu */

type Pilihan = { nama: string; harga: number; catatan: string };

/*
 * Katalog datar dari menu asli (lib/menu.ts) — tidak ada nama atau harga
 * yang ditulis ulang di berkas ini, jadi tidak mungkin ada item hantu
 * kalau buku menu nanti berubah. Catatan tiap item jatuh ke nama grupnya
 * kalau item itu memang tidak punya catatan.
 */
const katalog = new Map<string, Pilihan>();
for (const tab of menuTabs) {
  for (const grup of tab.groups) {
    for (const item of grup.items) {
      if (!katalog.has(item.name)) {
        katalog.set(item.name, {
          nama: item.name,
          harga: item.price,
          catatan: item.note ?? "",
        });
      }
    }
  }
}

/** Harga terendah → tertinggi di menu: dipakai sebagai ujung penggaris. */
const SKALA_MIN = 20000;
const SKALA_MAKS = 50000;
const SKALA_TICK = [20, 25, 30, 35, 40, 45, 50];

const PILIHAN = [
  "Kosu OG",
  "Gepecano",
  "Earthy Matcha",
  "Spaghetti Carbonara",
  "Mix Platter",
  "Salted Egg Chicken Rice",
  "Beef Supreme",
];

const menuSkala = PILIHAN.map((nama) => katalog.get(nama)).filter(
  (item): item is Pilihan => item !== undefined,
);

/** Posisi harga di penggaris 20rb → 50rb, 0..1. */
const posisiHarga = (harga: number) =>
  Math.min(1, Math.max(0, (harga - SKALA_MIN) / (SKALA_MAKS - SKALA_MIN)));

const fakta = [
  { label: "Jam", nilai: <>{cafe.hours}</> },
  {
    label: "Alamat",
    nilai: (
      <>
        {cafe.addressLines.map((baris) => (
          <span key={baris} style={{ display: "block" }}>
            {baris}
          </span>
        ))}
      </>
    ),
  },
  { label: "Patokan", nilai: <>{cafe.landmark}</> },
  {
    label: "Order",
    nilai: (
      <a href={cafe.grabfood} target="_blank" rel="noopener noreferrer">
        GrabFood — antar ke rumah
      </a>
    ),
  },
  {
    label: "Instagram",
    nilai: (
      <a href={cafe.instagram} target="_blank" rel="noopener noreferrer">
        {cafe.instagramHandle}
      </a>
    ),
  },
];

/* ------------------------------------------------------------------ halaman */

export default function VarianInstrumen() {
  return (
    <div className="ins on-ink">
      <InstrumenRig />

      {/* Langit: tiga pendar yang bergerak dari terang ke gelap mengikuti satu
          nilai --ins-p. Lapisan tetap, jadi tidak pernah ikut menggulir. */}
      <div className="ins-sky" aria-hidden="true">
        <div className="ins-sky__dasar" />
        <div className="ins-sky__pendar ins-sky__pendar--siang" />
        <div className="ins-sky__pendar ins-sky__pendar--senja" />
        <div className="ins-sky__pendar ins-sky__pendar--malam" />
        <div className="ins-sky__kasa" />
      </div>

      {/* ---------------------------------------------------------- hero */}
      <section className="ins-hero" aria-labelledby="ins-judul">
        <div className="ins-hero__stage">
          <div className="ins-shell">
            <header className="ins-hero__head">
              <div>
                <h1 id="ins-judul" className="ins-hero__brand">
                  Seasons Coffee <em>Malang</em>
                </h1>
                <p className="ins-hero__tagline">“{cafe.tagline}.”</p>
              </div>
              <p className="ins-hero__kicker">
                Bareng, Klojen · Malang
                <br />
                Buka tiap hari <b>10.00 – 01.00</b> WIB
              </p>
            </header>

            <div className="ins-hero__dial">
              <Dial />
            </div>

            <div className="ins-hero__foot">
              <ul className="ins-legend">
                {FASE.map((fase) => (
                  <li
                    key={fase.nama}
                    className="ins-legend__item"
                    style={{ "--u": fase.u } as CSSProperties}
                  >
                    <span className="ins-legend__dot" aria-hidden="true" />
                    <span className="ins-legend__jam">{fase.jam}</span>
                    <span className="ins-legend__nama">{fase.nama}</span>
                  </li>
                ))}
              </ul>

              <p className="ins-readout">
                <span id="ins-jam-mini">10.00</span> WIB · busur{" "}
                <span className="ins-readout__arc" id="ins-persen">
                  0%
                </span>
                <br />
                <span className="ins-hanya-gerak">Gulir untuk memutar busur</span>
                <span className="ins-hanya-diam">
                  Gerak dimatikan · busur penuh
                </span>
              </p>
            </div>

            <div className="ins-aksi">
              <a
                className="ins-tombol ins-tombol--isi"
                href={cafe.grabfood}
                target="_blank"
                rel="noopener noreferrer"
              >
                Pesan via GrabFood
              </a>
              <a
                className="ins-tombol"
                href={cafe.instagram}
                target="_blank"
                rel="noopener noreferrer"
              >
                {cafe.instagramHandle}
              </a>
              <a
                className="ins-tombol"
                href={cafe.maps}
                target="_blank"
                rel="noopener noreferrer"
              >
                Google Maps
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* --------------------------------------------------- 01 · jam buka */}
      <section className="ins-sec ins-sec--rapat" id="jam" aria-labelledby="ins-jam-judul">
        <div className="ins-shell">
          <p className="ins-ruler">
            <span className="ins-ruler__no">01</span>
            Jam operasional
            <span className="ins-ruler__garis" aria-hidden="true" />
            <span>15 jam</span>
          </p>

          <div className="ins-panel ins-panel--dua ins-panel--miring reveal">
            <div>
              <h2 id="ins-jam-judul" className="ins-h2">
                Buka <em>lima belas jam</em>, tutup pukul satu.
              </h2>
              <p className="ins-copy">
                Pukul 10.00 pintu dibuka, dan baru ditutup pukul 01.00. Lebih
                dari separuh waktunya sudah lewat senja — setelah pukul 17.30
                terang di ruangan ini datang dari lampu, bukan dari jendela.
              </p>
              <HoursArc />
            </div>

            <div>
              <dl className="ins-data">
                {fakta.map((baris) => (
                  <div key={baris.label} className="ins-data__baris">
                    <dt className="ins-data__label">{baris.label}</dt>
                    <dd className="ins-data__nilai">{baris.nilai}</dd>
                  </div>
                ))}
              </dl>

              <p className="ins-copy" style={{ marginTop: "18px", marginBottom: 0 }}>
                Ada area merokok di dalam, jadi yang datang berkelompok tidak
                perlu duduk terpisah. Colokan tersedia untuk yang kerja sampai
                larut.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------ 02 · skala menu */}
      <section className="ins-sec" id="menu" aria-labelledby="ins-menu-judul">
        <div className="ins-shell">
          <p className="ins-ruler">
            <span className="ins-ruler__no">02</span>
            Skala menu
            <span className="ins-ruler__garis" aria-hidden="true" />
            <span>Rp 20.000 – 50.000</span>
          </p>

          <div className="ins-panel reveal">
            <h2 id="ins-menu-judul" className="ins-h2">
              Tujuh yang sering dipesan, di satu <em>penggaris harga</em>.
            </h2>
            <p className="ins-copy">
              Nama dan harga apa adanya dari buku menu. Semakin ke kanan,
              semakin mahal — minuman menumpuk di kiri, makanan di kanan.
            </p>

            <ul className="ins-menu">
              {menuSkala.map((item) => (
                <li key={item.nama} className="ins-menu__item">
                  <span className="ins-menu__nama">
                    {item.nama}
                    {item.catatan ? (
                    <span className="ins-menu__catatan">{item.catatan}</span>
                  ) : null}
                  </span>

                  <span className="ins-gauge" aria-hidden="true">
                    <i
                      style={
                        { "--at": posisiHarga(item.harga) } as CSSProperties
                      }
                    />
                  </span>

                  <span className="ins-menu__harga">{rupiah(item.harga)}</span>
                </li>
              ))}
            </ul>

            <div className="ins-menu__skala" aria-hidden="true">
              <span className="ins-gauge__skala">
                {SKALA_TICK.map((nilai) => (
                  <span key={nilai}>{nilai}</span>
                ))}
              </span>
            </div>

            <p className="ins-copy" style={{ marginTop: "16px", marginBottom: 0 }}>
              Skala dalam ribu rupiah. Rentang lengkap: {priceRange.drinks} ·{" "}
              {priceRange.food} · {priceRange.breakfast}.
            </p>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------ 03 · tutup */}
      <section className="ins-sec" id="tutup" aria-labelledby="ins-tutup-judul">
        <div className="ins-shell">
          <p className="ins-ruler">
            <span className="ins-ruler__no">03</span>
            Tutup
            <span className="ins-ruler__garis" aria-hidden="true" />
            <span>01.00</span>
          </p>

          <div className="ins-panel reveal">
            <div className="ins-tutup">
              <div>
                <h2 id="ins-tutup-judul" className="ins-h2">
                  Ujung busur: <em>pukul satu</em>.
                </h2>
                <p className="ins-copy">
                  Kalau jarum sudah sampai ujung kanan, hari sudah pukul 01.00 —
                  waktunya kami tutup. Besok buka lagi pukul 10.00, dan busurnya
                  mulai dari awal.
                </p>
              </div>

              <div>
                <p className="ins-tutup__angka">01.00</p>
                <p className="ins-tutup__catatan">
                  Tutup tiap hari · buka lagi 10.00 WIB
                  <br />
                  {cafe.landmark}
                </p>
              </div>
            </div>

            <div className="ins-aksi ins-aksi--jauh">
              <a
                className="ins-tombol ins-tombol--isi"
                href={cafe.grabfood}
                target="_blank"
                rel="noopener noreferrer"
              >
                Pesan via GrabFood
              </a>
              <a
                className="ins-tombol"
                href={cafe.instagram}
                target="_blank"
                rel="noopener noreferrer"
              >
                {cafe.instagramHandle}
              </a>
              <a
                className="ins-tombol"
                href={cafe.maps}
                target="_blank"
                rel="noopener noreferrer"
              >
                {cafe.addressLines[0]}
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------- kaki */}
      <footer className="ins-kaki-wrap">
        <div className="ins-shell ins-kaki">
          <span>
            Seasons Coffee Malang · Jl. Srikaya No. 5, Bareng, Klojen
          </span>
          <a href="/">← Versi halaman utama</a>
        </div>
      </footer>
    </div>
  );
}
