import PhotoSlot from "@/components/PhotoSlot";
import { photoSlotById } from "@/lib/photoSlots";

/**
 * Seksi 09 · 22.00 – 23.00 · malam.
 *
 * Sampai seksi ini permukaan halaman sudah bergerak ke `#07211F`, jadi
 * kontras tidak lagi datang dari latar: seluruh tulisan berdiri di lembar
 * kertas — aturan yang sama seperti seksi senja, dan alasannya sama
 * (spec bagian 7 melarang teks telanjang di luar fase siang).
 *
 * Isinya hanya fakta yang sudah ada sumbernya: jam tutup 01.00, tiga suasana
 * yang disebut spec (nugas, nongkrong, ngedate), colokan, dan area merokok
 * di dalam. Tidak ada klaim jam dapur terakhir, tidak ada fasilitas yang
 * belum diverifikasi. Slot foto 6 (interior malam, 3:2) dan 7 (meja kerja
 * malam, 4:5) diangkat dari spec bagian 8.
 */
/*
 * Urutannya mengikuti pemetaan mode di spec bagian 3: nongkrong adalah mode
 * fase malam, jadi ia yang berdiri paling dekat dengan judul. Nugas dan
 * ngedate tetap disebut karena pemilik menyebut tiga suasana itu sekaligus.
 */
const modus = [
  {
    label: "Nongkrong",
    judul: "Datang berkelompok",
    teks: "Area merokok ada di dalam, jadi rombongan tidak perlu keluar-masuk.",
  },
  {
    label: "Nugas",
    judul: "Kerja sampai larut",
    teks: "Colokan tersedia untuk kerja, dan kami buka sampai pukul 01.00.",
  },
  {
    label: "Ngedate",
    judul: "Duduk berdua",
    teks: "Buka sampai pukul 01.00, jadi berdua pun tidak perlu buru-buru pulang.",
  },
];

export default function Malam() {
  const slotInteriorMalam = photoSlotById("interior-malam");
  const slotMejaMalam = photoSlotById("meja-malam");

  return (
    <section id="malam" className="relative" aria-labelledby="malam-title">
      <div className="shell pt-12 pb-20 lg:pt-16 lg:pb-28">
        <div className="sheet">
          <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-5">
              <div className="kepala-seksi">
                <p className="eyebrow">Seksi 09 · 22.00 – 23.00 · malam</p>
                <span className="lampu" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                </span>
              </div>

              <h2 id="malam-title" className="judul">
                Malam, dan lampu <em>masih</em> menyala.
              </h2>

              <p className="body-copy">
                Saat matahari benar-benar hilang, terang di ruangan ini datang
                dari lampu-lampu kecil di atas meja. Bagian lain dibiarkan
                gelap, dan yang terlihat tinggal lingkaran cahaya di tiap meja.
              </p>

              <p className="body-copy">
                Kami tutup pukul 01.00, jadi masih ada beberapa jam untuk
                menyelesaikan pekerjaan atau melanjutkan obrolan tanpa
                dikejar waktu.
              </p>

              <ul className="modus">
                {modus.map((item) => (
                  <li key={item.label}>
                    <span className="modus__label">{item.label}</span>
                    <span>
                      <h3 className="modus__judul">{item.judul}</h3>
                      <p className="modus__teks">{item.teks}</p>
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-7">
              <div className="grid gap-5">
                <PhotoSlot slot={slotInteriorMalam} />

                <div className="malam__kaki">
                  <PhotoSlot slot={slotMejaMalam} />

                  <div className="malam__tutup">
                    <p className="malam__tutup-label">Masih buka sampai</p>
                    <p className="malam__tutup-angka">01.00</p>
                    <p className="malam__tutup-catatan">
                      Setiap hari · 10.00 – 01.00 WIB
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
