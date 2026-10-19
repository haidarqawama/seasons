import Image from "next/image";

import { galleryShots } from "@/lib/menu";

/**
 * Seksi 08 · 21.30 · galeri produk.
 *
 * Isinya sembilan foto yang memang ada di folder proyek: packshot studio
 * berlatar krem, semua tanpa suasana ruangan. Bahasa lama seksi ini (bingkai
 * bergaris + ikon pixel + label "Fig.") diganti bingkai kertas, dan kalimat
 * pembukanya diperbaiki supaya tidak mengaku sebagai dokumentasi ruangan.
 */
export default function Gallery() {
  return (
    <section id="galeri" className="seksi relative">
      <div className="shell">
        <div className="sheet reveal">
          <div className="kepala-seksi">
            <p className="eyebrow">Seksi 08 · 21.30 · galeri produk</p>
            <span className="jam-sisi">21.30</span>
          </div>

          <div className="grid gap-8 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-5">
              <h2 className="judul">
                Sekilas dari <em>bar kami</em>.
              </h2>
            </div>

            <div className="lg:col-span-6 lg:col-start-7">
              <p className="body-copy">
                Sembilan packshot produk: latar krem studio, cahaya rata, tanpa
                orang dan tanpa suasana ruangan. Ini foto menu, bukan
                dokumentasi tempat.
              </p>

              <p className="catatan">
                Foto ruangan yang sesungguhnya — jendela sore, meja malam,
                orang bekerja — masih menunggu sesi jepret pemilik. Selama
                belum ada, kami tidak menambalnya dengan foto stok.
              </p>
            </div>
          </div>

          <ul className="mt-12 grid grid-cols-2 gap-x-5 gap-y-9 sm:grid-cols-3 lg:gap-x-6">
            {galleryShots.map((shot, i) => (
              <li key={shot.image}>
                <figure className="packshot">
                  <div className="packshot__frame">
                    <span className="packshot__wait" aria-hidden="true">
                      Packshot menu · menunggu gambar
                    </span>
                    <Image
                      src={shot.image}
                      alt={shot.alt}
                      width={1200}
                      height={1500}
                      sizes="(max-width: 640px) 46vw, (max-width: 1024px) 30vw, 28vw"
                    />
                  </div>

                  <figcaption className="packshot__teks">
                    <p className="nomor">
                      Fig. {String(i + 1).padStart(2, "0")}
                    </p>
                    <h3 className="nama nama--kecil mt-2">{shot.badge}</h3>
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
