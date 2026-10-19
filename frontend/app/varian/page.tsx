import type { Metadata } from "next";

import s from "./varian.module.css";

export const metadata: Metadata = {
  title: "Tiga varian landing — Seasons Coffee Malang",
  description:
    "Halaman pembanding: tiga arah berbeda untuk landing page Seasons Coffee Malang.",
};

const daftar = [
  {
    no: "Varian 01",
    judul: "Instrumen",
    rasa: "Busur waktu ditampilkan sebagai alat yang bisa dibaca — jarum, skala, dan posisi yang presisi, seperti instrumen di dinding ruangan.",
    href: "/varian/instrumen",
  },
  {
    no: "Varian 02",
    judul: "Sinematik",
    rasa: "Ruangan gelap-hangat dengan satu berkas cahaya jendela yang melebar lalu meredup saat scroll — dramatis dan teatrikal, seluruhnya dari cahaya dan tipografi, tanpa satu pun foto.",
    href: "/varian/sinematik",
  },
  {
    no: "Varian 03",
    judul: "Meja",
    rasa: "Sudut pandang orang yang sedang duduk: benda-benda nyata di atas meja bergeser mengikuti scroll — dekat, sehari-hari, dan tidak dibuat-buat.",
    href: "/varian/meja",
  },
];

export default function VarianIndexPage() {
  return (
    <div className={s.page}>
      <header className={s.head}>
        <div className={s.shell}>
          <p className={s.label}>Seasons Coffee Malang · pilih arah</p>
          <h1 className={s.title}>
            Tiga cara memperkenalkan <em>Seasons</em>.
          </h1>
          <p className={s.lede}>
            Isi ceritanya sama: nama, jam buka tiap hari 10.00–01.00 WIB,
            alamat di Jl. Srikaya No. 5 Bareng, menu, dan kanal pesan. Yang
            berbeda cuma cara halaman membawa cahayanya. Buka satu per satu,
            lalu pilih yang paling terasa seperti tempatnya.
          </p>
          <div className={s.rule} />
        </div>
      </header>

      <main>
        <div className={s.shell}>
          <ul className={s.grid}>
            {daftar.map((item) => (
              <li key={item.href} className={s.card}>
                <span className={s.cardNo}>{item.no}</span>
                <h2 className={s.cardTitle}>
                  <em>{item.judul}</em>
                </h2>
                <p className={s.cardText}>{item.rasa}</p>
                <a className={s.cardLink} href={item.href}>
                  Buka varian
                  <span className={s.arrow} aria-hidden="true">
                    →
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </main>

      <footer className={s.foot}>
        <div className={s.shell}>
          <p>
            Ketiga route dikerjakan terpisah. Kalau ada yang belum bisa dibuka,
            berarti masih dalam pengerjaan.
          </p>
          <a className={s.footLink} href="/">
            ← Kembali ke halaman utama
          </a>
        </div>
      </footer>
    </div>
  );
}
