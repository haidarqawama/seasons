import type { Metadata } from "next";

import { cafe, priceRange, rupiah, signatureCards } from "@/lib/menu";

import Jam from "./Jam";
import MejaMotion from "./MejaMotion";
import "./meja.css";

export const metadata: Metadata = {
  title: "Seasons Coffee Malang — varian Meja",
  description:
    "Varian tampilan Meja: satu meja dengan lembar menu, nota, papan tulis, jam dinding, dan lampu yang menyala. Cahayanya bergerak dari pukul 10.00 sampai 01.00 mengikuti gulir.",
};

/** Tiga andalan yang sudah ada di lib/menu.ts — tidak ada fakta baru. */
const favorit = signatureCards.slice(0, 3);

/**
 * Titik bola kapur di busur papan tulis. Posisinya dihitung
 * MejaMotion dari lengkung kuadratik yang sama dengan jalur di bawah,
 * jadi bola itu benar-benar berjalan dari 10.00 ke 01.00.
 */
export const busurPapan = { x0: 34, y0: 92, cx: 160, cy: 4, x1: 286, y1: 92 };

const rot = (deg: number) => ({ "--m2-rot": `${deg}deg` }) as React.CSSProperties;

export default function MejaVarian() {
  return (
    <>
      <MejaMotion />

      <div className="m2" id="m2-root">
        {/* ----------------------------------------------------
            Latar: dinding, berkas cahaya jendela, permukaan meja,
            pendar lampu, butir film, tepi gelap. Semuanya tetap —
            kedalaman datang dari laju geser yang berbeda.
            ---------------------------------------------------- */}
        <div className="m2-latar" aria-hidden="true">
          <div className="m2-ruang" />
          <div className="m2-jendela" />
          <div className="m2-kayu" />
          <div className="m2-pendar" />
          <div className="m2-buih" />
          <div className="m2-tepi" />
        </div>

        <main className="m2-isi">
          {/* ==================================================
              SEKSI 1 · 10.00 — pintu. Meja masih kena cahaya
              jendela: lembar menu, lembar favorit, papan tulis,
              nota yang terselip, dan es kopi susu di tatakan.
              ================================================== */}
          <section className="m2-seksi m2-seksi--hero" aria-labelledby="m2-judul">
            <p className="m2-jam-chip">
              <span className="m2-jam-chip__titik" aria-hidden="true" />
              jam halaman
              <b className="m2-angka" data-jam-teks>
                10.00
              </b>
            </p>

            {/* lembar menu utama — semua tulisan pokok halaman */}
            <figure
              className="m2-objek m2-hero__kertas"
              data-obj
              data-parallax="26"
            >
              <span className="m2-bayang" aria-hidden="true">
                <i />
              </span>
              <div className="m2-angkat" data-angkat data-angkat-y="88">
                <div className="m2-pose m2-kertas" style={rot(-2.1)}>
                  <span className="m2-selotip" aria-hidden="true" />
                  <p className="m2-label">Seksi 01 · 10.00 · pintu</p>

                  <h1 className="m2-judul" id="m2-judul">
                    Seasons <em>Coffee</em>
                    <br />
                    Malang
                  </h1>

                  <p className="m2-kutip">
                    “Whatever the seasons, we create a reason.”
                  </p>

                  <dl className="m2-baris">
                    <div>
                      <dt>Buka</dt>
                      <dd>Setiap hari, 10.00 – 01.00 WIB</dd>
                    </div>
                    <div>
                      <dt>Alamat</dt>
                      <dd>{cafe.addressLines.join(", ")}</dd>
                    </div>
                    <div>
                      <dt>Patokan</dt>
                      <dd>{cafe.landmark}</dd>
                    </div>
                    <div>
                      <dt>Harga</dt>
                      <dd>
                        {priceRange.drinks} · {priceRange.food} ·{" "}
                        {priceRange.breakfast}
                      </dd>
                    </div>
                  </dl>

                  <div className="m2-aksi">
                    <a
                      className="m2-aksi--utama"
                      href={cafe.grabfood}
                      rel="noopener"
                    >
                      GrabFood
                    </a>
                    <a href={cafe.instagram} rel="noopener">
                      {cafe.instagramHandle}
                    </a>
                    <a href={cafe.maps} rel="noopener">
                      Maps
                    </a>
                  </div>
                </div>
              </div>
            </figure>

            {/* lembar kedua: tiga andalan, menyelip di bawah lembar menu */}
            <figure
              className="m2-objek m2-hero__favorit m2-favorit-ponsel"
              data-obj
              data-parallax="40"
            >
              <span className="m2-bayang" aria-hidden="true">
                <i />
              </span>
              <div className="m2-angkat" data-angkat data-angkat-y="74">
                <div className="m2-pose m2-kertas" style={rot(1.6)}>
                  <span className="m2-selotip m2-selotip--kanan" aria-hidden="true" />
                  <p className="m2-label">Tiga yang paling sering dipesan</p>

                  <ul className="m2-menu">
                    {favorit.map((item) => (
                      <li key={item.name}>
                        <span className="m2-menu__nama">
                          {item.name}
                          {item.best ? (
                            <span className="m2-tanda">andalan</span>
                          ) : null}
                        </span>
                        <span className="m2-menu__harga m2-angka">
                          {item.priceLabel}
                        </span>
                        <span className="m2-menu__note">{item.note}</span>
                      </li>
                    ))}
                  </ul>

                  <p className="m2-catatan" style={{ marginTop: 12 }}>
                    Daftar lengkapnya ada di buku pesanan halaman utama.
                  </p>
                </div>
              </div>
            </figure>

            {/* papan tulis kecil: tagline dalam kapur + busur waktu */}
            <figure
              className="m2-objek m2-hero__papan"
              data-obj
              data-benda
              data-parallax="16"
            >
              <span className="m2-bayang" aria-hidden="true">
                <i />
              </span>
              <div className="m2-angkat" data-angkat data-angkat-y="62">
                <div className="m2-pose m2-papan" style={rot(1.7)}>
                  <div className="m2-papan__lembar">
                    <p className="m2-papan__label">
                      Papan tulis · busur cahaya
                    </p>
                    <p className="m2-papan__kata">
                      Whatever the seasons, we create a reason.
                    </p>

                    <svg
                      className="m2-papan__busur"
                      viewBox="0 0 320 124"
                      role="img"
                      aria-label="Busur waktu dari jam 10.00 sampai 01.00"
                    >
                      <path
                        d={`M ${busurPapan.x0} ${busurPapan.y0} Q ${busurPapan.cx} ${busurPapan.cy} ${busurPapan.x1} ${busurPapan.y1}`}
                        data-busur-jalur
                      />
                      <circle cx={busurPapan.x0} cy={busurPapan.y0} r="3.4" />
                      <circle cx={busurPapan.cx} cy={48} r="3.4" />
                      <circle cx={busurPapan.x1} cy={busurPapan.y1} r="3.4" />
                      <circle
                        r="6.2"
                        data-busur-titik
                        cx={busurPapan.x0}
                        cy={busurPapan.y0}
                      />
                      <text x={busurPapan.x0} y="110">
                        10.00
                      </text>
                      <text x={busurPapan.cx} y="70">
                        17.30
                      </text>
                      <text x={busurPapan.x1} y="110">
                        01.00
                      </text>
                    </svg>
                  </div>
                </div>
              </div>
            </figure>

            {/* nota yang terselip di bawah dua lembar tadi */}
            <figure
              className="m2-objek m2-hero__nota m2-hanya-besar"
              data-obj
              data-parallax="54"
            >
              <div className="m2-angkat" data-angkat data-angkat-y="58">
                <div className="m2-pose m2-nota" style={rot(4.2)}>
                  <p>SEASONS COFFEE MALANG</p>
                  <p>JL. SRIKAYA NO. 5</p>
                  <p>BARENG, KLOJEN</p>
                  <p className="m2-nota__pisah" aria-hidden="true" />
                  <p>BUKA 10.00 – 01.00</p>
                  <p>SETIAP HARI</p>
                  <p className="m2-nota__pisah" aria-hidden="true" />
                  <p>TERIMA KASIH</p>
                  <p aria-hidden="true">SUDAH MAMPIR</p>
                  <span className="m2-nota__kode" aria-hidden="true">
                    {Array.from({ length: 22 }, (_, i) => (
                      <i key={i} />
                    ))}
                  </span>
                </div>
              </div>
            </figure>

            {/* es kopi susu di tatakan gelas */}
            <figure
              className="m2-objek m2-hero__gelas m2-hanya-besar"
              data-obj
              data-benda
              data-parallax="64"
            >
              <span className="m2-bayang" aria-hidden="true">
                <i />
              </span>
              <div className="m2-angkat" data-angkat data-angkat-y="46">
                <div className="m2-pose" style={rot(1.2)} aria-hidden="true">
                  <span className="m2-tatakan" />
                  <div className="m2-gelas">
                    <span className="m2-gelas__aren" />
                    <span className="m2-gelas__es">
                      <i />
                      <i />
                      <i />
                    </span>
                    <span className="m2-gelas__kilap" />
                    <span className="m2-gelas__sedotan" />
                    <span className="m2-gelas__awan" />
                  </div>
                </div>
              </div>
            </figure>

            {/* toples biji kopi, lapisan yang paling jauh */}
            <figure
              className="m2-objek m2-hero__toples m2-hanya-besar"
              data-obj
              data-benda
              data-parallax="10"
            >
              <span className="m2-bayang" aria-hidden="true">
                <i />
              </span>
              <div className="m2-angkat" data-angkat data-angkat-y="52">
                <div className="m2-pose" style={rot(-3)} aria-hidden="true">
                  <div className="m2-toples">
                    <span className="m2-toples__tutup" />
                    <span className="m2-toples__biji">
                      {Array.from({ length: 14 }, (_, i) => (
                        <i
                          key={i}
                          style={{
                            left: `${(i * 37) % 74}px`,
                            top: `${Math.floor(i / 2) * 12 + (i % 3) * 3}px`,
                          }}
                        />
                      ))}
                    </span>
                  </div>
                </div>
              </div>
            </figure>

            {/* serbet + sendok: lapisan terdekat, lajunya paling cepat */}
            <div
              className="m2-objek m2-hero__dekat m2-hanya-besar"
              data-obj
              data-benda
              data-parallax="96"
              aria-hidden="true"
            >
              <div className="m2-angkat" data-angkat data-angkat-y="84">
                <div className="m2-pose" style={rot(2.6)}>
                  <div className="m2-serbet" />
                  <span className="m2-sendok" />
                </div>
              </div>
            </div>

            <p className="m2-gulir">
              gulir
              <span className="m2-gulir__garis" aria-hidden="true" />
            </p>
          </section>

          {/* ==================================================
              SEKSI 2 · senja → malam. Jam dinding di dinding,
              lampu meja menyala, dan plat jam besar di bawah jam.
              ================================================== */}
          <section
            className="m2-seksi m2-seksi--malam"
            aria-labelledby="m2-judul-jam"
          >
            <div className="m2-malam__atas">
              <figure
                className="m2-objek m2-jam-obj"
                data-obj
                data-parallax="14"
              >
                <span className="m2-bayang m2-bayang--bulat" aria-hidden="true">
                  <i />
                </span>
                <div className="m2-angkat" data-angkat data-angkat-y="38">
                  <div className="m2-pose" style={rot(0.8)}>
                    <Jam />
                  </div>
                </div>
              </figure>

              <div className="m2-plat">
                <p className="m2-label">Jam halaman · ikut gulir</p>
                <p className="m2-plat__angka" data-jam-teks>
                  10.00
                </p>
                <p className="m2-catatan m2-plat__jejak">
                  Buka setiap hari, 10.00 – 01.00 WIB. {cafe.landmark}.
                </p>
              </div>
            </div>

            <div className="m2-malam__bawah">
              <figure
                className="m2-objek m2-malam__kiri"
                data-obj
                data-parallax="30"
              >
                <span className="m2-bayang" aria-hidden="true">
                  <i />
                </span>
                <div className="m2-angkat" data-angkat data-angkat-y="60">
                  <div className="m2-pose m2-kertas" style={rot(-1.3)}>
                    <p className="m2-label">Seksi 02 · 17.30 – 01.00 · malam</p>

                    <h2 className="m2-judul m2-judul--dua" id="m2-judul-jam">
                      Satu meja, <em>lima belas</em> jam.
                    </h2>

                    <p className="m2-teks" style={{ marginTop: 14 }}>
                      Pukul 10.00 ruangan masih terang dari jendela. Menjelang
                      17.30 matahari masuk lebih miring, lalu lampu meja dan
                      lampu gantung dinyalakan satu per satu — bukan sekaligus.
                    </p>
                    <p className="m2-teks">
                      Sejak itu sampai 01.00, cahaya di ruangan ini lebih banyak
                      datang dari lampu daripada dari langit. Jam di halaman ini
                      mengikuti gulir, bukan waktu asli: satu kali gulir penuh
                      berarti lima belas jam.
                    </p>

                    <ul className="m2-fakta" style={{ marginTop: 20 }}>
                      <li>
                        <span className="m2-fakta__jam">10.00</span>
                        <span>
                          <h3 className="m2-fakta__judul">Pintu dibuka</h3>
                          <p className="m2-fakta__teks">
                            Meja paling depan kena cahaya jendela. Cocok untuk
                            kerja pagi atau paket breakfast.
                          </p>
                        </span>
                      </li>
                      <li>
                        <span className="m2-fakta__jam">17.30</span>
                        <span>
                          <h3 className="m2-fakta__judul">Lampu dinyalakan</h3>
                          <p className="m2-fakta__teks">
                            Matahari turun, lampu menyala satu per satu. Ruangan
                            berubah hangat dan belum ramai.
                          </p>
                        </span>
                      </li>
                      <li>
                        <span className="m2-fakta__jam">01.00</span>
                        <span>
                          <h3 className="m2-fakta__judul">Pintu ditutup</h3>
                          <p className="m2-fakta__teks">
                            Setiap hari, 10.00 sampai 01.00 WIB. Kalau datang
                            tengah malam, cahayanya sudah lampu semua.
                          </p>
                        </span>
                      </li>
                    </ul>

                    <p className="m2-label" style={{ marginTop: 18 }}>
                      Yang sering disebut tamu
                    </p>
                    <p className="m2-catatan" style={{ marginTop: 6 }}>
                      Indoor smoking area, jadi yang datang berkelompok tidak
                      perlu duduk terpisah. Colokan banyak dan suasananya tidak
                      ribut — bawa laptop, duduk berjam-jam juga dipersilakan.
                    </p>

                    <p className="m2-catatan" style={{ marginTop: 14 }}>
                      Harga: {rupiah(24000)} untuk Kosu OG, {rupiah(20000)}{" "}
                      sampai {rupiah(28000)} untuk minuman, dan makanan dari{" "}
                      {rupiah(24000)} sampai {rupiah(50000)}.
                    </p>
                  </div>
                </div>
              </figure>

              {/* lampu meja: pijar dan kerucutnya menyala dari --m2-lamp */}
              <figure
                className="m2-objek m2-lampu-obj"
                data-obj
                data-benda
                data-parallax="52"
              >
                <span className="m2-bayang" aria-hidden="true">
                  <i />
                </span>
                <div className="m2-angkat" data-angkat data-angkat-y="48">
                  <div className="m2-pose" style={rot(-3.4)}>
                    <div className="m2-lampu" aria-hidden="true">
                      <span className="m2-lampu__bara">
                        <i />
                      </span>
                      <span className="m2-lampu__kerucut" />
                      <span className="m2-lampu__kaki" />
                      <span className="m2-lampu__tiang" />
                      <span className="m2-lampu__kabel" />
                      <span className="m2-lampu__lengan" />
                      <span className="m2-lampu__pijar" />
                      <span className="m2-lampu__kap" />
                    </div>
                  </div>
                </div>
              </figure>
            </div>
          </section>

          {/* ==================================================
              SEKSI 3 · 01.00 — penutup singkat.
              ================================================== */}
          <section
            className="m2-seksi m2-seksi--tutup"
            aria-labelledby="m2-judul-tutup"
          >
            <div
              className="m2-objek m2-tutup__dekat"
              data-obj
              data-benda
              data-parallax="70"
              aria-hidden="true"
            >
              <div className="m2-angkat" data-angkat data-angkat-y="64">
                <div className="m2-pose" style={rot(-4)}>
                  <div className="m2-serbet" />
                  <span className="m2-sendok" />
                </div>
              </div>
            </div>

            <figure className="m2-objek" data-obj data-parallax="22">
              <span className="m2-bayang" aria-hidden="true">
                <i />
              </span>
              <div className="m2-angkat" data-angkat data-angkat-y="66">
                <div
                  className="m2-pose m2-kertas m2-tutup__kertas"
                  style={rot(1.2)}
                >
                  <span className="m2-selotip" aria-hidden="true" />
                  <p className="m2-label">Seksi 03 · 01.00 · pintu ditutup</p>

                  <h2 className="m2-judul m2-judul--dua" id="m2-judul-tutup">
                    Meja ini <em>selalu siap</em>.
                  </h2>

                  <p className="m2-teks" style={{ marginTop: 14 }}>
                    Mampir kapan saja antara pukul 10.00 dan 01.00. Kalau lebih
                    suka diantar, pesan lewat GrabFood; kalau mau lihat menunya
                    dulu, ada di Instagram.
                  </p>

                  <dl className="m2-baris" style={{ marginTop: 18 }}>
                    <div>
                      <dt>Alamat</dt>
                      <dd>{cafe.addressLines.join(", ")}</dd>
                    </div>
                    <div>
                      <dt>Patokan</dt>
                      <dd>{cafe.landmark}</dd>
                    </div>
                    <div>
                      <dt>Buka</dt>
                      <dd>Setiap hari, 10.00 – 01.00 WIB</dd>
                    </div>
                  </dl>

                  <div className="m2-aksi">
                    <a
                      className="m2-aksi--utama"
                      href={cafe.grabfood}
                      rel="noopener"
                    >
                      GrabFood
                    </a>
                    <a href={cafe.instagram} rel="noopener">
                      {cafe.instagramHandle}
                    </a>
                    <a href={cafe.maps} rel="noopener">
                      Google Maps
                    </a>
                  </div>
                </div>
              </div>
            </figure>
          </section>

          <footer className="m2-kaki">
            <div className="m2-kaki__slip">
              <span>Seasons Coffee Malang</span>
              <span>{cafe.name} · varian Meja</span>
              <a href="/">halaman utama</a>
            </div>
          </footer>
        </main>
      </div>
    </>
  );
}
