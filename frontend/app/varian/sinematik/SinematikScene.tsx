"use client";

import { useEffect, useRef } from "react";

import { cafe } from "@/lib/menu";

import s from "./sinematik.module.css";

/** Tiga momen senja — fakta yang sama dengan seksi senja di halaman utama. */
const momenSenja = [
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
    teks: "Lampu sudah menyala dan ruangan berubah hangat. Datang berdua di jam ini terasa pas.",
  },
];

const faktaPintu = [
  {
    no: "01",
    label: "Alamat",
    value: "Jl. Srikaya No. 5, Bareng, Klojen, Malang",
    href: cafe.maps,
  },
  { no: "02", label: "Jam", value: cafe.hours },
  { no: "03", label: "Instagram", value: cafe.instagramHandle, href: cafe.instagram },
];

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/**
 * Varian Sinematik — cahaya sebagai bahan.
 *
 * Satu nilai `--t` (progres scroll 0..1) jadi tulang punggung: seluruh
 * elemen cahaya (berkas jendela, palang, inti berkas, kolam di lantai,
 * pendar dinding, debu) membaca nilai yang sama lewat calc() di CSS. Turunan
 * keduanya cuma `--lamp`, masa tampil seksi lampu, yang membuat tiga titik
 * menyala satu per satu.
 *
 * Yang dianimasikan hanya opacity dan transform gradien di atas bidang
 * gelap yang diam — tidak ada background-color yang digerakkan, tidak ada
 * filter blur, dan tidak ada gerak yang dipacu cepat. Itu keputusan
 * sengaja: perubahan kecerahan yang terlalu cepat saat scroll terbaca
 * sebagai kedipan.
 *
 * Tanpa JS (atau saat prefers-reduced-motion), halaman berhenti di versi
 * statis yang tetap utuh — judul dan semua teks sudah terlihat dari CSS.
 */
export default function SinematikScene() {
  const stageRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    let cancelled = false;
    let bersih: Array<() => void> = [];

    const boot = async () => {
      try {
        const [{ gsap }, { ScrollTrigger }] = await Promise.all([
          import("gsap"),
          import("gsap/ScrollTrigger"),
        ]);
        if (cancelled) return;
        gsap.registerPlugin(ScrollTrigger);

        const mm = gsap.matchMedia();

        /* ---------- busur cahaya (hanya saat gerak diizinkan) ---------- */
        mm.add("(prefers-reduced-motion: no-preference)", () => {
          const tulisLamp = () => {
            const seksi = document.getElementById("sinematik-lampu");
            if (!seksi) {
              stage.style.setProperty("--lamp", "1");
              return;
            }
            const top = seksi.getBoundingClientRect().top;
            const dasar = window.innerHeight;
            const penuh = window.innerHeight * 0.3;
            stage.style.setProperty(
              "--lamp",
              clamp01((dasar - top) / (dasar - penuh)).toFixed(4),
            );
          };

          const tween = gsap.to(stage, {
            "--t": 1,
            ease: "none",
            scrollTrigger: {
              trigger: stage,
              start: "top top",
              end: "bottom bottom",
              scrub: 1.1,
              invalidateOnRefresh: true,
              onRefresh: () => tulisLamp(),
              onUpdate: () => tulisLamp(),
            },
          });

          /* ---------- berkas ikut kursor, hanya di perangkat berpenunjuk ---------- */
          const bersihPointer: Array<() => void> = [];
          if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
            let targetX = 0;
            let targetY = 0;
            let nowX = 0;
            let nowY = 0;

            const onMove = (event: PointerEvent) => {
              targetX = (event.clientX / window.innerWidth - 0.5) * 30;
              targetY = (event.clientY / window.innerHeight - 0.5) * 20;
            };
            const langkah = () => {
              nowX += (targetX - nowX) * 0.075;
              nowY += (targetY - nowY) * 0.075;
              stage.style.setProperty("--mx", `${nowX.toFixed(2)}px`);
              stage.style.setProperty("--my", `${nowY.toFixed(2)}px`);
            };

            window.addEventListener("pointermove", onMove, { passive: true });
            gsap.ticker.add(langkah);
            bersihPointer.push(() => {
              window.removeEventListener("pointermove", onMove);
              gsap.ticker.remove(langkah);
            });
          }

          bersih.push(...bersihPointer);

          return () => {
            tween.scrollTrigger?.kill();
            tween.kill();
          };
        });

        /* ---------- kembali ke keadaan statis saat gerak dimatikan ---------- */
        mm.add("(prefers-reduced-motion: reduce)", () => {
          stage.style.removeProperty("--t");
          stage.style.removeProperty("--lamp");
        });

        bersih.push(() => mm.revert());
      } catch (error) {
        // Tanpa GSAP halaman tetap utuh di versi statis dari CSS.
        console.warn("Busur cahaya varian sinematik dimatikan:", error);
      }
    };

    void boot();

    return () => {
      cancelled = true;
      bersih.forEach((fn) => fn());
      bersih = [];
    };
  }, []);

  return (
    <div ref={stageRef} className={s.stage}>
      {/* --------------------------------------------- 01 · pintu */}
      <header className={`${s.hero} ${s.heroTall}`}>
        <div className={s.lightField} aria-hidden="true">
          <div className={s.roomWarm} />
          <div className={s.beam} />
          <div className={s.beamCore} />
          <div className={s.beamBar} />
          <div className={s.pool} />
          <div className={s.dust}>
            <i />
            <i />
            <i />
            <i />
            <i />
          </div>
        </div>

        <div className={s.floor} aria-hidden="true">
          <div className={s.table} />
          <div className={s.cup} />
        </div>

        <div className={s.topbar}>
          <div className={s.shell}>
            <div className={s.topbarInner}>
              <p className={s.wordmark}>Seasons Coffee · Klojen</p>
              <a className={s.backlink} href="/varian">
                ← Semua varian
              </a>
            </div>
          </div>
        </div>

        <div className={`${s.shell} ${s.heroInner}`}>
          <p className={s.eyebrow}>
            Varian sinematik · ruangan yang baru dinyalakan
          </p>

          <h1 className={s.title}>
            <span className={s.mask}>
              <span className={s.line}>Seasons Coffee</span>
            </span>
            <span className={s.mask}>
              <span className={`${s.line} ${s.lineItalic}`}>Malang</span>
            </span>
          </h1>

          <div className={s.ruleGrow} aria-hidden="true" />

          <p className={s.lede}>
            Satu ruangan, tiga suasana. Siang yang terang, senja saat lampu
            dinyalakan satu per satu, lalu malam yang menemani sampai pukul
            satu. <em>{cafe.tagline}.</em>
          </p>

          <dl className={s.facts}>
            {faktaPintu.map((item) => (
              <div key={item.no} className={s.factRow}>
                <dt className={s.factLabel}>
                  <span className={s.factNo}>{item.no}</span>
                  {item.label}
                </dt>
                <dd className={s.factValue}>
                  {item.href ? (
                    <a
                      className={s.factLink}
                      href={item.href}
                      target="_blank"
                      rel="noopener noreferrer"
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

          <div className={s.actions}>
            <a
              className={`${s.btn} ${s.btnSolid}`}
              href={cafe.grabfood}
              target="_blank"
              rel="noopener noreferrer"
            >
              Pesan via GrabFood
            </a>
            <a
              className={s.btn}
              href={cafe.maps}
              target="_blank"
              rel="noopener noreferrer"
            >
              Lihat di Google Maps
            </a>
          </div>

          <p className={s.cue}>
            <span className={s.cueLine} aria-hidden="true" />
            10.00 → 01.00 · cahaya bergerak mengikuti scroll
          </p>
        </div>
      </header>

      <main>
        {/* --------------------------------------- 02 · lampu dinyalakan */}
        <section
          id="sinematik-lampu"
          className={s.lamps}
          aria-labelledby="sinematik-lampu-title"
        >
          <div className={s.lampsGlow} aria-hidden="true" />

          <div className={`${s.shell} ${s.lampsInner}`}>
            <div className={s.lampsHead}>
              <p className={s.eyebrow}>Seksi 02 · 17.30 – 18.30 · sore</p>
              <span className={s.bulbs} aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
            </div>

            <h2 id="sinematik-lampu-title" className={s.sectionTitle}>
              Menjelang senja, lampu <em>dinyalakan</em>.
            </h2>

            <p className={s.body}>
              Pukul 17.30 matahari masuk lebih miring dari arah jendela depan,
              dan ruangan berubah jingga. Setengah jam kemudian lampu di dalam
              mulai menyala — satu per satu, bukan sekaligus.
            </p>
            <p className={s.body}>
              Dari jam ini sampai tutup, cahaya di dalam lebih banyak datang
              dari lampu daripada dari langit. Kalau mau datang berdua, jam ini
              yang kami tandai: ruangan belum penuh, suasananya sudah hangat.
            </p>

            <ul className={s.lampList}>
              {momenSenja.map((item) => (
                <li key={item.jam} className={s.lampItem}>
                  <span className={s.lampDot} aria-hidden="true" />
                  <span className={s.lampClock}>{item.jam}</span>
                  <span className={s.lampBody}>
                    <h3>{item.judul}</h3>
                    <p>{item.teks}</p>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ------------------------------------------ 03 · menjelang 01.00 */}
        <section className={s.night} aria-labelledby="sinematik-malam-title">
          <div className={s.nightGlow} aria-hidden="true" />

          <div className={`${s.shell} ${s.nightInner}`}>
            <p className={s.eyebrow}>Seksi 03 · 01.00 · tutup</p>
            <p id="sinematik-malam-title" className={s.clockBig}>
              01.00
            </p>
            <p className={s.clockNote}>{cafe.hours}</p>

            <div className={s.nightGrid}>
              <div className={s.nightBlock}>
                <h3>Alamat</h3>
                <address>
                  {cafe.addressLines.map((baris) => (
                    <span key={baris} style={{ display: "block" }}>
                      {baris}
                    </span>
                  ))}
                  {cafe.landmark}
                </address>
              </div>

              <div className={s.nightBlock}>
                <h3>Pesan &amp; cari</h3>
                <p>
                  Sampai pukul satu dini hari, dapur dan bar tetap jalan.
                  Pesan antar langsung lewat GrabFood, atau lihat ulasan dan
                  foto terbaru di Instagram.
                </p>
                <div className={s.nightLinks}>
                  <a
                    className={`${s.btn} ${s.btnSolid}`}
                    href={cafe.grabfood}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    GrabFood
                  </a>
                  <a
                    className={s.btn}
                    href={cafe.instagram}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {cafe.instagramHandle}
                  </a>
                  <a
                    className={s.btn}
                    href={cafe.maps}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Google Maps
                  </a>
                </div>
              </div>
            </div>

            <p className={s.tagline}>“{cafe.tagline}.”</p>

            <div className={s.nightFoot}>
              <p>Seasons Coffee Malang · Bareng, Klojen</p>
              <a className={s.backlink} href="/varian">
                ← Semua varian
              </a>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
