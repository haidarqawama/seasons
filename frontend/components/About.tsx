import { cafe } from "@/lib/menu";

/**
 * Seksi 03 · 14.30 · nugas.
 *
 * Seksi gelap lama (bg-ink + ikon pixel + label terracotta) diganti satu
 * lembar kertas. Isinya tetap tiga alasan yang sama; yang berubah cuma
 * tempatnya di busur cahaya — seksi ini duduk di jam 14.30, dan teksnya
 * di kertas supaya tetap terbaca di seluruh fase.
 *
 * Daftar alasan memakai `.kartu` dari globals.css: kolom kiri dipakai untuk
 * nomor urut, bukan jam.
 */
const alasan = [
  {
    n: "01",
    title: "Indoor smoking area",
    body: "Rokok boleh dinikmati di dalam ruangan, jadi yang datang berkelompok tidak perlu duduk terpisah.",
  },
  {
    n: "02",
    title: "Nyaman buat kerja",
    body: "Colokan banyak, cahaya pas buat layar, dan suasananya tidak ribut. Bawa laptop, duduk berjam-jam juga dipersilakan.",
  },
  {
    n: "03",
    title: "Buka sampai dini hari",
    body: "Setiap hari dari jam 10 pagi sampai jam 1 malam. Kapan pun mau mampir, kami pasti buka.",
  },
];

export default function About() {
  return (
    <section id="fasilitas" className="seksi relative">
      <div className="shell">
        <div className="sheet reveal">
          <div className="kepala-seksi">
            <p className="eyebrow">Seksi 03 · 14.30 · nugas</p>
            <span className="jam-sisi">14.30</span>
          </div>

          <div className="lembar-isi">
            <div>
              <h2 className="judul">
                Kenapa orang <em>betah</em>.
              </h2>

              <p className="body-copy">
                Mampir kapan aja, duduk seenaknya. Tempatnya tenang, kopinya
                enak, dan makanannya mengenyangkan — buat kerja, ngobrol, atau
                sekadar pulang lebih lambat dari biasanya.
              </p>

              <p className="jam">
                <span className="jam__dot" aria-hidden="true" />
                Buka tiap hari · 10.00 – 01.00 WIB
              </p>
            </div>

            <div className="lembar-isi__kanan">
              <p className="label">Tiga yang paling sering disebut</p>

              <ul className="kartu">
                {alasan.map((item) => (
                  <li key={item.n}>
                    <span className="kartu__jam">{item.n}</span>
                    <span>
                      <h3 className="kartu__judul">{item.title}</h3>
                      <p className="kartu__teks">{item.body}</p>
                    </span>
                  </li>
                ))}
              </ul>

              <p className="catatan catatan-bergaris">
                Alamat kami {cafe.addressLines[0]}, Bareng, Klojen.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
