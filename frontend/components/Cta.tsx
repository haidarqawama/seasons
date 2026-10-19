import { cafe } from "@/lib/menu";

/**
 * Seksi 12 · 01.00 · mampir.
 *
 * Versi lama seksi ini foto layar penuh dengan tumpukan overlay gelap,
 * garis scanline, sapuan cahaya, dan type besar yang dipecah dua baris.
 * Semua itu bahasa visual yang berbeda dari seksi lain. Sekarang penutupnya
 * satu lembar kertas: ajakan, jam, dan tiga tautan yang memang kami punya —
 * GrabFood, Instagram DM, dan Google Maps.
 */
export default function Cta() {
  return (
    <section id="mampir" className="seksi relative">
      <div className="shell">
        <div className="sheet reveal">
          <div className="kepala-seksi">
            <p className="eyebrow">Seksi 12 · 01.00 · mampir</p>
            <span className="jam-sisi">01.00</span>
          </div>

          <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-7">
              <h2 className="ajakan">
                Mampir, <em>ya</em>.
              </h2>

              <p className="jam mt-7">
                <span className="jam__dot" aria-hidden="true" />
                Buka tiap hari · 10.00 – 01.00 WIB
              </p>
            </div>

            <div className="lg:col-span-4 lg:col-start-9">
              <p className="body-copy">
                Mau ngobrol, kerja, atau sekadar lewat — pintunya kebuka dari
                pagi sampai lewat tengah malam. Kalau jauh, pesannya bisa
                lewat GrabFood.
              </p>

              <div className="aksi">
                <a
                  className="tombol tombol--solid"
                  href={cafe.grabfood}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Pesan via GrabFood
                  <span className="tanda-panah" aria-hidden="true" />
                </a>
                <a
                  className="tombol"
                  href={cafe.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  DM <span className="normal-case">{cafe.instagramHandle}</span>
                </a>
                <a
                  className="tombol"
                  href={cafe.maps}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Google Maps
                </a>
              </div>
            </div>
          </div>

          <p className="catatan catatan-bergaris">
            Halaman ini berhenti di jam 01.00 — jam kami tutup. Alamat, jam,
            dan harga di atas semuanya masih berlaku besok.
          </p>
        </div>
      </div>
    </section>
  );
}
