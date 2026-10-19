"use client";

import { useEffect } from "react";

import { jamBusur, namaFase } from "./arc";

/**
 * Mesin gerak varian Instrumen.
 *
 * Seluruh halaman digerakkan oleh SATU nilai: `--ins-p` (0 → 1) yang
 * ditulis ke elemen <html>. Isi busur, sudut jarum, nyala tick, penanda
 * fase di legend, dan tiga lapis langit semuanya turunan dari nilai itu di
 * CSS — di sini tidak ada tween kedua yang berjalan sendiri, jadi tidak
 * mungkin ada dua gerakan yang saling bertabrakan.
 *
 * Pemetaannya dua ruas, dan itu sengaja:
 *
 *   ruas 1  scroll di dalam hero (110svh)  →  p 0 → 0.60   · jam 10.00 → 19.00
 *   ruas 2  sisa halaman                   →  p 0.60 → 1    · jam 19.00 → 01.00
 *
 * Ruas pertama cepat karena di situlah dialnya berdiri sendiri; ruas kedua
 * lambat supaya bacaan jam terus bergerak selama seksi pendukung, bukan
 * berhenti di 19.00 sepanjang dua layar.
 *
 * Yang bergerak cuma angka yang ditulis; jam besar dan angka bacaan hanya
 * ditulis ulang kalau menitnya benar-benar berganti, jadi tidak ada kerja
 * sia-sia 60 kali per detik.
 *
 * prefers-reduced-motion ditangani `gsap.matchMedia()`: tanpa animasi sama
 * sekali, halaman dipaku di p = 1 oleh CSS (busur penuh, jarum di 01.00),
 * dan komponen ini hanya mengisi teksnya supaya bacaan tetap masuk akal.
 * Tanpa JavaScript, halaman tinggal di nilai awal p = 0 — busur utuh
 * menggambar 10.00 di ujung kiri, tidak ada elemen yang menggantung.
 */
export default function InstrumenRig() {
  useEffect(() => {
    const root = document.documentElement;
    const jamBesar = document.getElementById("ins-clock");
    const namaFaseBesar = document.getElementById("ins-fase");
    const jamMini = document.getElementById("ins-jam-mini");
    const persen = document.getElementById("ins-persen");

    let terakhirP = Number.NaN;
    let terakhirJam = "";

    const tulis = (p: number, pakaiVariabel = true) => {
      const nilai = Math.min(1, Math.max(0, p));

      // Ambang 0,0005 ≈ 0,4 menit: cukup halus untuk jarum, tapi membuang
      // perubahan yang tidak terlihat supaya tidak menulis tiap sub-piksel.
      if (pakaiVariabel && Math.abs(nilai - terakhirP) > 0.0005) {
        terakhirP = nilai;
        root.style.setProperty("--ins-p", nilai.toFixed(4));
      }

      const jam = jamBusur(nilai);
      if (jam !== terakhirJam) {
        terakhirJam = jam;
        if (jamBesar) jamBesar.textContent = jam;
        if (jamMini) jamMini.textContent = jam;
      }

      const fase = namaFase(nilai);
      if (namaFaseBesar && namaFaseBesar.textContent !== fase) {
        namaFaseBesar.textContent = fase;
      }

      const angka = `${Math.round(nilai * 100)}%`;
      if (persen && persen.textContent !== angka) persen.textContent = angka;
    };

    // ---- mode tenang: tidak ada gerak, hanya teks yang dirapikan ----
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      tulis(1, false);
      return;
    }

    let cancelled = false;
    let mm: { revert: () => void } | undefined;

    const boot = async () => {
      try {
        const [{ gsap }, { ScrollTrigger }] = await Promise.all([
          import("gsap"),
          import("gsap/ScrollTrigger"),
        ]);
        if (cancelled) return;
        gsap.registerPlugin(ScrollTrigger);

        const media = gsap.matchMedia();
        mm = media;

        media.add("(prefers-reduced-motion: no-preference)", () => {
          /** Jarak scroll dokumen. */
          const jarakMaks = () =>
            Math.max(1, document.documentElement.scrollHeight - window.innerHeight);

          /** Porsi scroll yang dihabiskan hero sebelum panggungnya lepas. */
          let ride = 0;
          const ukur = () => {
            const hero = document.querySelector<HTMLElement>(".ins-hero");
            const panggung =
              document.querySelector<HTMLElement>(".ins-hero__stage");
            const maks = jarakMaks();
            ride =
              hero && panggung
                ? Math.min(maks * 0.85, Math.max(1, hero.offsetHeight - panggung.offsetHeight))
                : maks * 0.4;
          };

          const P_HERO = 0.6; // jam 19.00 di ujung ruas pertama

          /** Fraksi scroll dokumen → posisi busur. */
          const busur = (x: number) => {
            const maks = jarakMaks();
            const rx = Math.min(0.92, ride / maks);
            const p =
              x <= rx
                ? (x / Math.max(1e-6, rx)) * P_HERO
                : P_HERO + ((x - rx) / Math.max(1e-6, 1 - rx)) * (1 - P_HERO);
            return Math.min(1, Math.max(0, p));
          };

          /*
           * Satu tween tanpa properti visual: yang dijalankan cuma angka
           * `state.x` (fraksi scroll 0 → 1) dengan `scrub`, lalu nilainya
           * dipetakan ke busur. Cara ini dipilih supaya penghalusan scrub
           * benar-benar bekerja pada nilai yang digambar — kalau posisi
           * scroll mentah yang dibaca (self.scroll()), busur akan menempel
           * kaku pada frame terakhir dan `scrub` tidak terasa.
           */
          const state = { x: 0 };
          const tween = gsap.to(state, {
            x: 1,
            ease: "none",
            duration: 1,
            scrollTrigger: {
              trigger: document.documentElement,
              start: "top top",
              end: () => jarakMaks(),
              scrub: 0.55,
              invalidateOnRefresh: true,
              onRefresh: (self) => {
                ukur();
                tulis(busur(self.progress));
              },
            },
            onUpdate: () => tulis(busur(state.x)),
          });

          return () => {
            tween.scrollTrigger?.kill();
            tween.kill();
          };
        });
      } catch (error) {
        // Tanpa GSAP halaman tetap utuh: dial diam di 10.00 (nilai awal CSS)
        // dan tidak ada elemen yang bergantung pada gerak.
        console.warn("Busur instrumen dimatikan:", error);
      }
    };

    void boot();

    return () => {
      cancelled = true;
      mm?.revert();
    };
  }, []);

  return null;
}
