import Image from "next/image";

/**
 * Seksi 06 · 20.00 · di bar.
 *
 * Versi lama seksi ini memakai riak konsentris, sprite glitch, garis scanline,
 * dan empat kartu yang dipaku di posisi absolut di atas foto. Semua itu
 * dibuang. Empat langkahnya sekarang jadi deret di atas kertas — urut, bisa
 * dibaca dari atas ke bawah, dan tidak lagi menuntut layar lebar.
 */
const langkah = [
  {
    n: "01",
    title: "Pilih biji",
    body: "Biji dipilih yang masih segar. Tanggal sangrainya dicatat, bukan cuma dipajang.",
  },
  {
    n: "02",
    title: "Giling pas pesanan",
    body: "Digiling begitu ada yang pesan, biar aromanya tidak hilang di jalan.",
  },
  {
    n: "03",
    title: "Racik di bar",
    body: "Signature diracik satu per satu. Kosu OG pakai base aren, bukan sirup.",
  },
  {
    n: "04",
    title: "Sajikan nonstop",
    body: "Keluar dari bar jam 10 pagi sampai 1 malam. Setiap hari, tidak pilih hari.",
  },
];

export default function Process() {
  return (
    <section id="proses" className="seksi relative">
      <div className="shell">
        <div className="sheet reveal">
          <div className="kepala-seksi">
            <p className="eyebrow">Seksi 06 · 20.00 · di bar</p>
            <span className="jam-sisi">20.00</span>
          </div>

          <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-8">
              <h2 className="judul">
                Dari biji <em>ke meja</em>.
              </h2>

              <p className="body-copy">
                Tidak ada dapur rahasia. Empat langkah ini yang terjadi setiap
                kali kamu duduk dan memesan.
              </p>

              <ul className="kartu">
                {langkah.map((item) => (
                  <li key={item.n}>
                    <span className="kartu__jam">{item.n}</span>
                    <span>
                      <h3 className="kartu__judul">{item.title}</h3>
                      <p className="kartu__teks">{item.body}</p>
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-4 lg:col-start-9">
              <figure className="packshot">
                <div className="packshot__frame">
                  <span className="packshot__wait" aria-hidden="true">
                    Packshot menu · menunggu gambar
                  </span>
                  <Image
                    src="/menu/kosu-og.jpg"
                    alt="Segelas Kosu OG, es kopi susu base aren, di latar krem studio"
                    width={1000}
                    height={1500}
                    sizes="(max-width: 1024px) 60vw, 330px"
                  />
                </div>

                <figcaption className="packshot__teks">
                  <p className="nomor">Packshot produk</p>
                  <h3 className="nama mt-2">Kosu OG</h3>
                  <p className="catatan mt-2">
                    Latar krem rata, tanpa suasana ruangan. Foto bar yang
                    sebenarnya masih menunggu sesi jepret pemilik.
                  </p>
                </figcaption>
              </figure>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
