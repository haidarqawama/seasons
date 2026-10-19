import Image from "next/image";

import PhotoSlot from "@/components/PhotoSlot";
import { cafe } from "@/lib/menu";
import { photoSlotById } from "@/lib/photoSlots";

/**
 * Seksi 01 · Pintu (fase paling terang).
 *
 * Sisa bahasa visual pixel/glitch sudah dibuang dari hero: tidak ada sprite
 * glitch, kata hantu raksasa, maupun garis rambut piksel. Yang tersisa cuma
 * nama brand, satu jam buka, satu foto, dan strip fakta sebagai label pintu.
 *
 * Semua tulisan duduk di lembar kertas. Permukaan di belakangnya digerakkan
 * DayArc, jadi hero tidak punya warna latar sendiri — di situ pergeseran
 * cahaya mulai terlihat.
 */
export default function Hero() {
  const slotInterior = photoSlotById("interior-siang");

  const fakta = [
    { id: "01", label: "Alamat", value: cafe.addressLines[0] + ", Bareng, Klojen", href: cafe.maps },
    { id: "02", label: "Jam", value: cafe.hours },
    { id: "03", label: "Instagram", value: cafe.instagramHandle, href: cafe.instagram },
  ];

  return (
    <section id="top" className="relative">
      <div className="shell pt-[104px] pb-9 sm:pt-[124px] sm:pb-10 lg:pt-[140px] lg:pb-11">
        <p className="eyebrow masuk">
          Coffee shop di Klojen, Malang · buka tiap hari
        </p>

        <div className="sheet masuk masuk--lambat mt-5">
          <div className="grid gap-10 lg:grid-cols-12 lg:gap-14">
            <div className="lg:col-span-7">
              <h1 className="brand">
                Seasons Coffee <em>Malang</em>
              </h1>

              <p className="tagline">“{cafe.tagline}.”</p>

              <p className="jam">
                <span className="jam__dot" aria-hidden="true" />
                Buka tiap hari · 10.00 – 01.00 WIB
              </p>

              <p className="prose">
                Kopi susu, makanan, dan colokan yang cukup buat kerja
                sampai dini hari. Ada area merokok di dalam, jadi yang
                datang berkelompok tidak perlu duduk terpisah. Alamatnya
                di Bareng — patokan sehari-hari kami pertigaan Kepundung.
              </p>

              <dl className="pintu">
                {fakta.map((item) => (
                  <div key={item.id} className="pintu__row">
                    <dt className="pintu__label">
                      <span className="pintu__no">{item.id}</span>
                      {item.label}
                    </dt>
                    <dd className="pintu__value">
                      {item.href ? (
                        <a
                          className="pintu__link sweep"
                          href={item.href}
                          target={item.href.startsWith("http") ? "_blank" : undefined}
                          rel={item.href.startsWith("http") ? "noopener noreferrer" : undefined}
                        >
                          {item.value}
                        </a>
                      ) : (
                        item.value
                      )}
                    </dd>
                  </div>
                ))}
              </dl>

              <div className="aksi">
                <a className="tombol tombol--solid" href="#menu">
                  Lihat halaman menu
                </a>
                <a
                  className="tombol"
                  href={cafe.grabfood}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Pesan via GrabFood
                </a>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="grid gap-6 sm:grid-cols-2 lg:gap-7">
                <PhotoSlot slot={slotInterior} />

                <figure className="packshot">
                  <div className="packshot__frame">
                    <span className="packshot__wait" aria-hidden="true">
                      Packshot menu · menunggu gambar
                    </span>
                    <Image
                      src="/menu/kosu-og.jpg"
                      alt="Segelas Kosu OG, es kopi susu base aren, dipotret di latar krem studio"
                      width={1333}
                      height={2000}
                      priority
                      sizes="(max-width: 640px) 90vw, (max-width: 1024px) 45vw, 250px"
                    />
                  </div>
                  <figcaption className="packshot__caption">
                    Foto menu yang kami punya sekarang: Kosu OG, latar krem
                    studio. Ini packshot produk, bukan dokumentasi ruangan —
                    slot di sebelahnya yang akan mengisi cerita cahaya.
                  </figcaption>
                </figure>
              </div>
            </div>
          </div>
        </div>

        <p className="arah" aria-hidden="true">
          <span className="arah__line" />
          10.00 → 17.30 · cahaya bergerak dari jendela depan
          <span className="arah__line" />
        </p>
      </div>
    </section>
  );
}
