import Image from "next/image";

import { signatureCards } from "@/lib/menu";

/** Meta ringkas per kartu. Nama dan harga tetap datang dari lib/menu.ts. */
const meta: Record<string, string> = {
  "Kosu OG": "Signature kopi susu",
  Gepecano: "Black series",
  "Rona Muda": "Mocktail yoghurt",
  "Chocolate Series": "Cokelat · 3 varian",
  "Pasta Series": "Makanan · 3 varian",
  "Pizza Series": "Makanan · 3 varian",
};

/**
 * Seksi 05 · 19.00 · andalan.
 *
 * Enam packshot krem yang sudah ada tetap dipakai — spec memang menaruh
 * packshot di panel terang, bukan di foto suasana. Yang berubah: bingkainya
 * sekarang kertas (keluarga `.packshot`), namanya Newsreader, dan harganya
 * pindah ke IBM Plex Mono. Ikon pixel "best" diganti label mono.
 */
export default function Signature() {
  return (
    <section id="signature" className="seksi relative">
      <div className="shell">
        <div className="sheet reveal">
          <div className="kepala-seksi">
            <p className="eyebrow">Seksi 05 · 19.00 · andalan</p>
            <span className="jam-sisi">19.00</span>
          </div>

          <div className="grid gap-8 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-6">
              <h2 className="judul">
                Paling sering <em>dipesan</em>.
              </h2>
            </div>

            <div className="lg:col-span-6 lg:col-start-7">
              <p className="body-copy">
                Enam yang paling sering keluar dari bar. Kopi susu base aren,
                americano dengan sentuhan buah, mocktail, sampai pizza tipis
                yang tepinya renyah.
              </p>

              <div className="aksi">
                <a className="tombol tombol--solid" href="#menu">
                  Buka buku menu
                  <span className="tanda-panah" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>

          <ul className="mt-12 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {signatureCards.map((card, i) => (
              <li key={card.name}>
                <figure className="packshot">
                  <div className="packshot__frame">
                    <span className="packshot__wait" aria-hidden="true">
                      Packshot menu · menunggu gambar
                    </span>
                    <Image
                      src={card.image}
                      alt={card.alt}
                      width={1000}
                      height={1500}
                      sizes="(max-width: 640px) 90vw, (max-width: 1024px) 45vw, 30vw"
                    />
                  </div>

                  <figcaption className="packshot__teks">
                    <p className="nomor">
                      0{i + 1} · {meta[card.name] ?? "Menu"}
                      {card.best && (
                        <span className="tanda">Sering dipesan</span>
                      )}
                    </p>

                    <h3 className="nama mt-2">{card.name}</h3>
                    <p className="harga mt-1">{card.priceLabel}</p>
                    <p className="catatan mt-2">{card.note}</p>
                  </figcaption>
                </figure>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
