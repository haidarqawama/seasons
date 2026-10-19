import Image from "next/image";

import SuasanaSwitch from "@/components/SuasanaSwitch";
import { cafe } from "@/lib/menu";

const tautanCepat = [
  { href: "#menu", label: "Menu" },
  { href: "#tentang", label: "Tentang" },
  { href: "#proses", label: "Proses" },
  { href: "#galeri", label: "Galeri" },
  { href: "#lokasi", label: "Lokasi" },
];

const tautanLuar = [
  { href: cafe.instagram, label: cafe.instagramHandle, hurufKecil: true },
  { href: cafe.grabfood, label: "GrabFood" },
  { href: cafe.maps, label: "Google Maps" },
];

/**
 * Penutup halaman.
 *
 * Footer lama adalah bidang hijau tua dengan tekstur piksel di kakinya dan
 * ikon pixel di kolom tautan. Sekarang footer satu lembar kertas yang sama
 * dengan seksi lain, jadi halaman benar-benar berhenti di satu bahasa.
 *
 * Di baris paling bawah ada elemen kosong ber-atribut `data-suasana-slot`:
 * itu tempat saklar manual "matikan efek suasana" yang diisi di tahap akhir.
 * Ruangnya sudah dipesan (lebar 240px, tinggi 44px) supaya tidak perlu
 * menggeser tata letak lagi. Jangan diisi dari sini.
 */
export default function Footer() {
  return (
    <footer className="seksi relative">
      <div className="shell">
        <div className="sheet reveal">
          <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-4">
              <Image
                src="/logo/hijau.png"
                alt="Logo Seasons Coffee Malang"
                width={200}
                height={200}
                className="h-12 w-12 object-contain"
              />

              <p className="kaki__merek mt-5">Seasons Coffee Malang</p>
              <p className="kaki__kutip">“{cafe.tagline}”</p>

              <p className="catatan mt-5">
                Jl. Srikaya No. 5, Bareng, Klojen. Patokan pertigaan
                Kepundung, buka tiap hari 10.00 – 01.00 WIB.
              </p>
            </div>

            <nav
              aria-label="Navigasi footer"
              className="lg:col-span-2 lg:col-start-6"
            >
              <p className="kaki__judul">Mau ke mana</p>

              <ul className="space-y-3">
                {tautanCepat.map((link) => (
                  <li key={link.href}>
                    <a className="label sweep" href={link.href}>
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>

            <div className="lg:col-span-3">
              <p className="kaki__judul">Terhubung</p>

              <ul className="space-y-3">
                {tautanLuar.map((tautan) => (
                  <li key={tautan.label}>
                    <a
                      className="label inline-flex items-center gap-2.5 tautan-kertas"
                      href={tautan.href}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <span
                        className={
                          tautan.hurufKecil ? "normal-case" : undefined
                        }
                      >
                        {tautan.label}
                      </span>
                      <span className="tanda-panah" aria-hidden="true" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-3 lg:col-start-10">
              <p className="kaki__judul">Belum sempat mampir?</p>

              <p className="catatan">
                Pesan dari rumah aja, kami kirim lewat GrabFood.
              </p>

              <a
                className="tombol mt-5"
                href={cafe.grabfood}
                target="_blank"
                rel="noopener noreferrer"
              >
                Buka GrabFood
                <span className="tanda-panah" aria-hidden="true" />
              </a>
            </div>
          </div>

          <div className="kaki__kaki">
            <p className="label">
              © {new Date().getFullYear()} Seasons Coffee Malang
            </p>
            <p className="label normal-case">{cafe.instagramHandle}</p>
            <p className="label">Jl. Srikaya No. 5 · Klojen, Malang</p>
            <p className="label">Buka tiap hari · 10.00 – 01.00 WIB</p>

            {/* Saklar manual efek suasana. Slotnya sudah dipesan di
                sections.css (lebar 240px, tinggi 44px), jadi tata letak
                footer tidak bergeser. */}
            <div className="kaki__slot" data-suasana-slot>
              <SuasanaSwitch />
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
