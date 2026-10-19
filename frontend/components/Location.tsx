import PhotoSlot from "@/components/PhotoSlot";
import { cafe } from "@/lib/menu";
import { photoSlotById } from "@/lib/photoSlots";

/**
 * Seksi 11 · 00.30 · lokasi & jam.
 *
 * "Peta piksel" lama dihapus: itu gambar karangan, bukan peta. Sebagai
 * gantinya slot foto 09 (patokan Kepundung & jalan Srikaya) duduk di kertas,
 * dengan tombol rute ke Google Maps tepat di bawahnya. Alamat dan jamnya
 * semua dari lib/menu.ts, tidak ada yang ditambah.
 */
export default function Location() {
  const slotPatokan = photoSlotById("patokan");

  return (
    <section id="lokasi" className="seksi relative">
      <div className="shell">
        <div className="sheet reveal">
          <div className="kepala-seksi">
            <p className="eyebrow">Seksi 11 · 00.30 · lokasi & jam</p>
            <span className="jam-sisi">00.30</span>
          </div>

          <div className="lembar-isi">
            <div>
              <h2 className="judul">
                Masih kebuka <em>sampai jam satu</em>.
              </h2>

              <p className="body-copy">
                Alamatnya di Bareng, Klojen. Patokan sehari-hari kami pertigaan
                Kepundung.
              </p>

              <dl className="pintu">
                <div className="pintu__row">
                  <dt className="pintu__label">
                    <span className="pintu__no">01</span>
                    Alamat
                  </dt>
                  <dd className="pintu__value">
                    {cafe.addressLines.map((line) => (
                      <span key={line} className="block">
                        {line}
                      </span>
                    ))}
                    <span className="label mt-2 block">{cafe.landmark}</span>
                  </dd>
                </div>

                <div className="pintu__row">
                  <dt className="pintu__label">
                    <span className="pintu__no">02</span>
                    Jam buka
                  </dt>
                  <dd className="pintu__value">
                    <span className="jam">
                      <span className="jam__dot" aria-hidden="true" />
                      {cafe.hours}
                    </span>
                  </dd>
                </div>

                <div className="pintu__row">
                  <dt className="pintu__label">
                    <span className="pintu__no">03</span>
                    Kontak
                  </dt>
                  <dd className="pintu__value">
                    <a
                      className="tautan-kertas"
                      href={cafe.instagram}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {cafe.instagramHandle}
                    </a>
                    <span className="block">
                      <a
                        className="tautan-kertas"
                        href={cafe.grabfood}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Pesan lewat GrabFood
                      </a>
                    </span>
                  </dd>
                </div>
              </dl>
            </div>

            <div className="lembar-isi__kanan">
              <PhotoSlot slot={slotPatokan} />

              <p className="catatan catatan-bergaris">
                Kami tidak menggambar peta sendiri — rute yang paling akurat
                tetap dari Google Maps.
              </p>

              <div className="aksi">
                <a
                  className="tombol tombol--solid"
                  href={cafe.maps}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Buka rute di Maps
                  <span className="tanda-panah" aria-hidden="true" />
                </a>
                <a
                  className="tombol"
                  href={cafe.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Tanya via DM
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
