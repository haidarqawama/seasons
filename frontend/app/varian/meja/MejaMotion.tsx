"use client";

import { useEffect } from "react";

import { mixOklab, sampleArc } from "@/lib/lightPhases";

/**
 * Penggerak varian "Meja".
 *
 * Satu nilai gulir jadi tulang punggung: `self.progress` dari satu
 * ScrollTrigger sepanjang dokumen. Nilai itu ditulis ke --meja-prog
 * pada wadah, lalu dibaca semua benda lewat calc() di meja.css —
 * jarum jam, geser bayangan, laju lapisan latar.
 *
 * Selain itu controller ini menulis tiga hal:
 *   1. Palet runtime (--m2-surface, --m2-paper, --m2-glow, …) dari
 *      sampleArc(), jadi busur cahayanya sama dengan halaman utama.
 *   2. Warna meja dan dinding dari palet kecil milik varian ini,
 *      dicampur di OKLab supaya perpindahannya tidak keruh.
 *   3. Label jam yang berjalan 10.00 → 01.00.
 *
 * Gerak berat hanya dipasang di cabang `prefers-reduced-motion:
 * no-preference`. Pengguna yang meminta halaman tenang mendapat
 * versi diam: jam berhenti di 17.30, lampu sudah menyala, semua
 * benda duduk di tempatnya.
 */

type WarnaKayu = {
  p: number;
  kayu: string;
  kayu2: string;
  ruang: string;
  ruang2: string;
  jendela: string;
  tepi: number;
};

/** Tiga titik busur untuk meja + dinding. Bukan token halaman utama:
 *  permukaan kayu tidak ada di palet sana. */
const KAYU: WarnaKayu[] = [
  {
    p: 0,
    kayu: "#e3c79e",
    kayu2: "#c2a076",
    ruang: "#fdf7ec",
    ruang2: "#efe3d0",
    jendela: "#fff3d8",
    tepi: 0.3,
  },
  {
    p: 0.5,
    kayu: "#d8a870",
    kayu2: "#a87848",
    ruang: "#f3dfc4",
    ruang2: "#e5c9a2",
    jendela: "#ffc98a",
    tepi: 0.34,
  },
  {
    p: 1,
    kayu: "#4b3626",
    kayu2: "#2a1d14",
    ruang: "#0a2523",
    ruang2: "#0f2f2b",
    jendela: "#e9b378",
    tepi: 0.58,
  },
];

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** Campur dua titik palet kayu sesuai posisi di busur. */
function paletKayu(p: number) {
  const x = clamp01(p);
  const atas = x <= 0.5 ? KAYU[0] : KAYU[1];
  const bawah = x <= 0.5 ? KAYU[1] : KAYU[2];
  const t = x <= 0.5 ? x / 0.5 : (x - 0.5) / 0.5;
  return {
    kayu: mixOklab(atas.kayu, bawah.kayu, t),
    kayu2: mixOklab(atas.kayu2, bawah.kayu2, t),
    ruang: mixOklab(atas.ruang, bawah.ruang, t),
    ruang2: mixOklab(atas.ruang2, bawah.ruang2, t),
    jendela: mixOklab(atas.jendela, bawah.jendela, t),
    tepi: atas.tepi + (bawah.tepi - atas.tepi) * t,
  };
}

/**
 * Pukul berapa pada satu titik busur. Busur meliput 10.00 → 01.00
 * (lima belas jam), jadi jamnya dimodulo 24 dan jam 25.xx dibaca
 * sebagai 01.xx. Format titik seperti di seluruh halaman: "17.30".
 */
function jamBusur(p: number) {
  const menit = Math.round((600 + clamp01(p) * 900) % 1440);
  const j = Math.floor(menit / 60);
  const m = menit % 60;
  return `${String(j).padStart(2, "0")}.${String(m).padStart(2, "0")}`;
}

export default function MejaMotion() {
  useEffect(() => {
    const akar = document.getElementById("m2-root");
    if (!akar) return;

    let batal = false;
    let ctx: { revert: () => void } | undefined;
    let label = "";

    const tulis = (p: number) => {
      const prog = clamp01(p);
      const s = sampleArc(prog);
      const k = paletKayu(prog);
      const gaya = akar.style;

      gaya.setProperty("--meja-prog", prog.toFixed(4));
      gaya.setProperty("--m2-lamp", s.lamp.toFixed(3));
      gaya.setProperty("--m2-surface", s.surface);
      gaya.setProperty("--m2-surface-2", s.surface2);
      gaya.setProperty("--m2-rule", s.rule);
      gaya.setProperty("--m2-ink", s.text);
      gaya.setProperty("--m2-ink-muted", s.muted);
      gaya.setProperty("--m2-accent", s.accent);
      gaya.setProperty("--m2-paper", s.paper);
      gaya.setProperty("--m2-paper-rule", s.paperRule);
      gaya.setProperty("--m2-paper-accent", s.paperAccent);
      gaya.setProperty("--m2-glow", s.glow);
      gaya.setProperty("--m2-kayu", k.kayu);
      gaya.setProperty("--m2-kayu-2", k.kayu2);
      gaya.setProperty("--m2-ruang", k.ruang);
      gaya.setProperty("--m2-ruang-2", k.ruang2);
      gaya.setProperty("--m2-jendela", k.jendela);
      gaya.setProperty("--m2-tepi", k.tepi.toFixed(3));
      /*
       * Bayangan bergeser mengikuti arah cahaya: saat matahari masih
       * di kiri, bayangan jatuh ke kanan (positif); saat lampu jadi
       * sumber utama, bayangan tertarik ke tengah.
       */
      gaya.setProperty("--m2-bayang-x", `${(22 - prog * 28).toFixed(1)}px`);

      const teksBaru = jamBusur(prog);
      if (teksBaru !== label) {
        label = teksBaru;
        document.querySelectorAll<HTMLElement>("[data-jam-teks]").forEach((el) => {
          el.textContent = teksBaru;
        });
      }
    };

    const mulai = async () => {
      const tenang = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      // Versi tenang: satu kali tulis, titik tengah busur (17.30).
      // Tanpa GSAP sama sekali — tidak ada transform yang dipasang.
      if (tenang) {
        tulis(0.5);
        return;
      }

      try {
        const [{ gsap }, { ScrollTrigger }] = await Promise.all([
          import("gsap"),
          import("gsap/ScrollTrigger"),
        ]);
        if (batal) return;
        gsap.registerPlugin(ScrollTrigger);
        akar.classList.add("m2-hidup");

        ctx = gsap.context(() => {
          const mm = gsap.matchMedia();

          mm.add("(prefers-reduced-motion: no-preference)", () => {
            /* ---- 1. tulang punggung: satu nilai gulir ---- */
            ScrollTrigger.create({
              trigger: document.documentElement,
              start: "top top",
              end: () =>
                Math.max(1, document.documentElement.scrollHeight - window.innerHeight),
              invalidateOnRefresh: true,
              onRefresh: (self) => tulis(self.progress),
              onUpdate: (self) => tulis(self.progress),
            });

            tulis(0);

            const kecil = () => (window.innerWidth < 1024 ? 0.45 : 1);

            /* ---- 2. reveal terangkat, bukan fade ---- */
            const semuaAngkat = gsap.utils.toArray<HTMLElement>("[data-angkat]");
            const heroAngkat = semuaAngkat.filter((el) =>
              el.closest(".m2-seksi--hero"),
            );
            const sisaAngkat = semuaAngkat.filter(
              (el) => !el.closest(".m2-seksi--hero"),
            );

            if (heroAngkat.length) {
              gsap.fromTo(
                heroAngkat,
                {
                  y: (_i, el: HTMLElement) => Number(el.dataset.angkatY ?? 66),
                  rotateX: 13,
                  scale: 0.965,
                  transformPerspective: 1100,
                  transformOrigin: "50% 100%",
                },
                {
                  y: 0,
                  rotateX: 0,
                  scale: 1,
                  duration: 1.05,
                  ease: "power3.out",
                  stagger: 0.085,
                  delay: 0.1,
                },
              );
            }

            sisaAngkat.forEach((el) => {
              gsap.fromTo(
                el,
                {
                  y: Number(el.dataset.angkatY ?? 54),
                  rotateX: 12,
                  scale: 0.97,
                  transformPerspective: 1100,
                  transformOrigin: "50% 100%",
                },
                {
                  y: 0,
                  rotateX: 0,
                  scale: 1,
                  duration: 0.95,
                  ease: "power3.out",
                  scrollTrigger: {
                    trigger: el.closest(".m2-seksi") ?? el,
                    start: "top 78%",
                    once: true,
                  },
                },
              );
            });

            /* ---- 3. bayangan: tertinggal di meja saat benda terangkat ---- */
            document.querySelectorAll<HTMLElement>(".m2-bayang i").forEach((el) => {
              const hero = !!el.closest(".m2-seksi--hero");
              gsap.fromTo(
                el,
                { scaleX: 0.5, scaleY: 0.62, opacity: 0.22 },
                {
                  scaleX: 1,
                  scaleY: 1,
                  opacity: 1,
                  duration: hero ? 1.15 : 0.95,
                  ease: "power3.out",
                  delay: hero ? 0.16 : 0,
                  scrollTrigger: hero
                    ? undefined
                    : {
                        trigger: el.closest(".m2-seksi") ?? el,
                        start: "top 78%",
                        once: true,
                      },
                },
              );
            });

            /* ---- 4. parallax per benda, tiap lapisan lajunya beda ---- */
            gsap.utils.toArray<HTMLElement>("[data-parallax]").forEach((el) => {
              const jarak = Number(el.dataset.parallax) || 18;
              gsap.fromTo(
                el,
                { y: () => jarak * kecil() },
                {
                  y: () => -jarak * kecil(),
                  ease: "none",
                  scrollTrigger: {
                    trigger: el.closest(".m2-seksi") ?? el,
                    start: "top bottom",
                    end: "bottom top",
                    scrub: 0.7,
                    invalidateOnRefresh: true,
                  },
                },
              );
            });
          });
        }, akar);
      } catch (err) {
        // Tanpa GSAP halaman tetap utuh: latar berhenti di fase siang,
        // semua benda sudah duduk di tempatnya.
        console.warn("Gerak varian Meja dimatikan:", err);
      }
    };

    void mulai();

    return () => {
      batal = true;
      ctx?.revert();
    };
  }, []);

  return null;
}
