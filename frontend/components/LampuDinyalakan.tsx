import PhotoSlot from "@/components/PhotoSlot";
import { photoSlotById } from "@/lib/photoSlots";

/**
 * Seksi 4 · Lampu dinyalakan (fase senja, 17.30 – 18.30).
 *
 * Ini satu-satunya seksi yang di-pin di halaman. Pin-nya dipasang DayArc,
 * dan hanya kalau isi seksi muat dalam satu layar — kalau tidak, seksi
 * berjalan biasa supaya tidak ada isi yang tersangkut tak terlihat.
 *
 * Tiga titik lampu di kanan atas lembar menyala bertahap mengikuti progres
 * scroll (lewat --arc-lamp-alpha). Latar di belakang lembar juga menghangat
 * dan pendar lampunya naik di rentang yang sama.
 */
const faktaSenja = [
  {
    jam: "17.45",
    judul: "Arah cahaya pindah",
    teks: "Matahari turun di sisi barat. Jendela masih sumber utama, tapi dinding mulai kehilangan terangnya.",
  },
  {
    jam: "18.00",
    judul: "Lampu dalam menyala",
    teks: "Lampu gantung dan lampu meja dinyalakan satu per satu, bukan sekaligus. Bagian depan masih kebagian sisa terang.",
  },
  {
    jam: "18.30",
    judul: "Belum ramai",
    teks: "Biasanya masih longgar sebelum puncak malam. Meja dua orang di sisi jendela paling enak di jam ini.",
  },
];

export default function LampuDinyalakan() {
  const slotSenja = photoSlotById("senja-jendela");
  const slotLampu = photoSlotById("lampu-detail");

  return (
    <section
      id="lampu-dinyalakan"
      className="relative"
      aria-labelledby="lampu-dinyalakan-title"
    >
      <div className="shell pt-12 pb-20 lg:pt-16 lg:pb-28">
        <div className="grid items-start gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-7">
            <div className="sheet">
              <div className="kepala-seksi">
                <p className="eyebrow">Seksi 02 · 17.30 – 18.30 · sore</p>
                <span className="lampu" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                </span>
              </div>

              <h2 id="lampu-dinyalakan-title" className="judul">
                Menjelang senja, lampu <em>dinyalakan</em>.
              </h2>

              <p className="body-copy">
                Pukul 17.30 matahari masuk lebih miring dari arah jendela
                depan, dan ruangan berubah jingga. Setengah jam kemudian
                lampu di dalam mulai menyala — satu per satu, bukan
                sekaligus.
              </p>

              <p className="body-copy">
                Dari jam ini sampai tutup, cahaya di dalam ruangan lebih
                banyak datang dari lampu daripada dari langit. Kalau mau
                datang berdua, jam ini yang kami tandai: ruangan belum
                penuh, dan suasananya sudah hangat.
              </p>

              <ul className="kartu">
                {faktaSenja.map((item) => (
                  <li key={item.jam}>
                    <span className="kartu__jam">{item.jam}</span>
                    <span>
                      <h3 className="kartu__judul">{item.judul}</h3>
                      <p className="kartu__teks">{item.teks}</p>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="sheet">
              <div className="grid gap-5 sm:grid-cols-2 lg:gap-6">
                <PhotoSlot slot={slotSenja} />
                <PhotoSlot slot={slotLampu} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
