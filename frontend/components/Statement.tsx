import { cafe } from "@/lib/menu";

/**
 * Seksi 02 · 12.00 · peta halaman.
 *
 * Ini pintu masuk separuh halaman yang gelap. Bahasa lamanya (blok raksasa
 * "SEASONS COFFEE" dengan dither dan ikon pixel) sudah dibuang: yang tersisa
 * satu lembar kertas berisi kalimat pembuka, dan daftar isi halaman yang
 * menyebut jam tiap seksi di bawahnya.
 *
 * Daftar isi itu bukan hiasan — ia menggantikan type hantu sebagai penanda
 * bab, sekaligus memberi tahu pengunjung apa yang ada di jam berapa.
 */

const isiHalaman = [
  { jam: "14.30", nama: "Fasilitas", href: "#fasilitas" },
  { jam: "19.00", nama: "Yang paling sering dipesan", href: "#signature" },
  { jam: "20.00", nama: "Dari biji ke meja", href: "#proses" },
  { jam: "21.00", nama: "Buku menu", href: "#menu" },
  { jam: "21.30", nama: "Galeri produk", href: "#galeri" },
  { jam: "22.00", nama: "Malam", href: "#malam" },
  { jam: "23.30", nama: "Buku tamu", href: "#ulasan" },
  { jam: "00.30", nama: "Lokasi & jam", href: "#lokasi" },
  { jam: "01.00", nama: "Mampir", href: "#mampir" },
];

export default function Statement() {
  return (
    <section id="tentang" className="seksi seksi--rapat relative">
      <div className="shell">
        <div className="sheet reveal">
          <div className="kepala-seksi">
            <p className="eyebrow">Seksi 02 · 12.00 · peta halaman</p>
            <span className="jam-sisi">12.00</span>
          </div>

          <div className="lembar-isi">
            <div>
              <h2 className="judul">
                Apa yang bikin <em>beda</em>.
              </h2>

              <p className="body-copy">
                Seasons Coffee Malang itu tempat ngopi di Bareng, Klojen.
                Kopinya diracik satu per satu, makanannya dimasak setelah
                dipesan, dan ruangannya dibuat betah buat duduk lama — dari
                pagi sampai lewat tengah malam.
              </p>

              <p className="body-copy">
                Alamatnya di {cafe.addressLines[0]}, patokan sehari-hari kami
                pertigaan Kepundung.
              </p>
            </div>

            <div className="lembar-isi__kanan">
              <nav aria-label="Daftar isi halaman">
                <p className="label">Di halaman ini</p>

                <ul className="isi mt-4">
                  {isiHalaman.map((item) => (
                    <li key={item.href}>
                      <a className="isi__tautan" href={item.href}>
                        <span className="isi__jam">{item.jam}</span>
                        <span className="isi__nama">{item.nama}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
