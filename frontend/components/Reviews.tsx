import PhotoSlot from "@/components/PhotoSlot";
import { reviews } from "@/lib/menu";
import { photoSlotById } from "@/lib/photoSlots";

/**
 * Seksi 10 · 23.30 · buku tamu.
 *
 * Tiga ulasan yang sudah ada disusun sebagai catatan buku tamu: nomor mono,
 * kutipan Newsreader, meta mono. Di sebelahnya duduk slot foto 08 — ephemera
 * asli. Slot itu memakai `PhotoSlot` yang sama dengan seksi lain, bukan
 * komponen paralel.
 */
export default function Reviews() {
  const slotEphemera = photoSlotById("ephemera");

  return (
    <section id="ulasan" className="seksi relative">
      <div className="shell">
        <div className="sheet reveal">
          <div className="kepala-seksi">
            <p className="eyebrow">Seksi 10 · 23.30 · buku tamu</p>
            <span className="jam-sisi">23.30</span>
          </div>

          <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-6">
              <h2 className="judul">
                Kata yang udah <em>mampir</em>.
              </h2>

              <p className="body-copy">
                Dicatat apa adanya, tanpa dipilih-pilih. Tiga yang paling
                sering disebut.
              </p>

              <ul className="tamu mt-2">
                {reviews.map((review, i) => (
                  <li key={review.quote} className="tamu__baris">
                    <span className="tamu__no" aria-hidden="true">
                      0{i + 1}
                    </span>
                    <span>
                      <blockquote className="tamu__kutip">
                        {review.quote}
                      </blockquote>
                      <p className="tamu__meta">{review.meta}</p>
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-5 lg:col-start-8">
              <PhotoSlot slot={slotEphemera} />

              <p className="catatan catatan-bergaris">
                Kalau nota pelanggan atau tiket pesanan belum tersedia, foto
                papan tulis menu di lokasi sudah cukup. Foto itu tidak butuh
                izin siapa pun, termasuk pelanggan yang duduk di ruangan.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
