"use client";

import { useEffect } from "react";

import { EVENT_SUASANA, suasanaAwal } from "@/components/SuasanaSwitch";
import { ARC_BOUNDS, ARC_REACH, lightPhases, sampleArc } from "@/lib/lightPhases";

type Props = {
  /**
   * Plafon busur. Halaman memuat busur penuh (ARC_REACH = akhir fase malam),
   * jadi tidak perlu diubah lagi.
   */
  reach?: number;
  /** Seksi yang di-pin. Spec hanya mengizinkan satu pin, di seksi senja. */
  pinTargetId?: string;
  /** Seksi yang menandai malam mulai masuk layar (jangkar tengah busur). */
  malamTargetId?: string;
};

/**
 * Sumbu cahaya halaman.
 *
 * Tiga lapisan latar `position: fixed`, satu per fase, disusun dari yang
 * paling gelap di bawah sampai paling terang di atas. Yang bergerak cuma
 * opacity lapisan; warna fase tiap lapisan diam. Lapisan-lapisan itu membawa
 * pendarnya sendiri (radial matahari + lampu dalam), bukan warna bidang:
 * bidang halaman diwarnai body dari `--arc-surface`. Satu nilai
 * `--arc-progress` dari GSAP ScrollTrigger (`scrub: 1`) menggerakkan opasitas
 * lapisan, warna teks, aksen, dan kertas. Warna tunggal (teks, aksen, garis,
 * permukaan) diinterpolasi di OKLab/OKLCH supaya tidak keruh; khusus ruas
 * senja → malam, permukaan ditempuh lewat jembatan hangat (ARC_BRIDGE) —
 * lihat catatan di lib/lightPhases.ts.
 *
 * Bentuk busur: empat ruas, dengan jangkar yang diukur dari dokumen nyata.
 *
 *   ruas 1  0        → xSenja    progress 0    → 0.50
 *   ruas 2  xSenja   → xLandai   progress 0.50 → 0.60
 *   ruas 3  xLandai  → xMalam    progress 0.60 → 0.78
 *   ruas 4  xMalam   → 0.82      progress 0.78 → 1.00, lalu datar
 *
 * Ruas 1 pendek dan cepat: seksi "Lampu dinyalakan" duduk di 21–25 persen
 * jarak scroll, jadi senja penuh harus dicapai di sana. Ruas 2 sengaja
 * ditarik landai supaya paruh pertama halaman tetap terang — di 50 persen
 * scroll permukaannya masih krem hangat (#deb598, L* 76,6). Ruas 3 dan 4
 * membawa halaman ke malam tepat saat seksi malam masuk layar, dengan laju per
 * persen scroll yang sama seperti dulu; yang berubah hanya letaknya, lebih
 * awal 20 persen halaman, supaya seksi "Malam" tidak dibaca di latar terang.
 *
 * Lampu dalam seksi senja tidak ikut busur. Tiga titik lampu itu dikendalikan
 * masa tampil seksi senja sendiri (`--lampu-nyala`), supaya titik pertama
 * menyala di dekat nol dan titik terakhir tepat saat pin lepas.
 *
 * Mode tenang: kalau pengguna mematikan "efek suasana" di footer (saklar di
 * SuasanaSwitch), halaman dikunci di fase senja tanpa pergeseran dan tanpa
 * pin. Perilaku ini sama dengan `prefers-reduced-motion: reduce`; bedanya
 * hanya sumber keputusannya (pilihan tersimpan vs preferensi sistem).
 *
 * Penanda `data-suasana="tenang"` sudah dipasang skrip inline di <head>
 * (app/layout.tsx) sebelum paint pertama, dan hanya bobot tiga lapisan latar
 * yang ikut dikunci di globals.css. Sisa tokennya (kertas, teks, aksen)
 * dirapikan di sini begitu halaman hidup — selisihnya sangat kecil dan tidak
 * terlihat.
 *
 * Tanpa JS halaman tinggal di fase siang (nilai default globals.css) dan
 * lampu tiga titik tetap mati; tidak ada konten yang bergantung pada busur.
 */
export default function DayArc({
  reach = ARC_REACH,
  pinTargetId = "lampu-dinyalakan",
  malamTargetId = "malam",
}: Props) {
  useEffect(() => {
    const root = document.documentElement;
    let cancelled = false;
    let cleanup: (() => void) | undefined;
    /** Penanda pasangan pasang/lepas, supaya pemasangan yang sudah usang
     *  (pengguna membalik saklar saat import GSAP belum selesai) tidak
     *  meninggalkan ScrollTrigger yatim. */
    let token = 0;
    let last = Number.NaN;

    const apply = (progress: number) => {
      if (Math.abs(progress - last) < 0.0004) return;
      last = progress;
      const s = sampleArc(progress);

      root.style.setProperty("--arc-progress", s.progress.toFixed(4));

      for (const phase of lightPhases) {
        root.style.setProperty(
          `--arc-layer-${phase.id}`,
          s.layers[phase.id].toFixed(4),
        );
      }

      root.style.setProperty("--arc-surface", s.surface);
      root.style.setProperty("--arc-surface-2", s.surface2);
      root.style.setProperty("--arc-rule", s.rule);
      root.style.setProperty("--arc-ink", s.text);
      root.style.setProperty("--arc-ink-muted", s.muted);
      root.style.setProperty("--arc-accent", s.accent);
      root.style.setProperty("--arc-paper", s.paper);
      root.style.setProperty("--arc-paper-rule", s.paperRule);
      root.style.setProperty("--arc-paper-accent", s.paperAccent);
      root.style.setProperty("--arc-glow", s.glow);
      root.style.setProperty("--arc-glow-x", `${s.glowX}%`);
      root.style.setProperty("--arc-glow-y", `${s.glowY}%`);
      root.style.setProperty("--arc-glow-alpha", s.glowAlpha.toFixed(3));
      root.style.setProperty("--arc-lamp-alpha", s.lamp.toFixed(3));

      // penanda fase terdekat, dipakai untuk memeriksa dan untuk gaya kecil
      const nearest =
        s.progress <= ARC_BOUNDS.day + 0.015
          ? "day"
          : s.progress >= ARC_BOUNDS.night - 0.015
            ? "night"
            : s.progress >= ARC_BOUNDS.dusk - 0.015
              ? "dusk"
              : "transisi";
      root.dataset.light = nearest;
    };

    /** Halaman dikunci di senja: tanpa pergeseran, lampu seksi senja penuh. */
    const pakuTenang = () => {
      apply(ARC_BOUNDS.dusk);
      root.dataset.light = "dusk";
      root.style.setProperty("--lampu-nyala", "1");
    };

    /** Buang seluruh ScrollTrigger — busur dan pin sekaligus. */
    const lepas = () => {
      token++;
      cleanup?.();
      cleanup = undefined;
    };

    const pasang = async () => {
      if (cleanup || cancelled) return;
      const milik = token;
      try {
        const [{ gsap }, { ScrollTrigger }] = await Promise.all([
          import("gsap"),
          import("gsap/ScrollTrigger"),
        ]);
        if (cancelled || milik !== token) return;
        // pengguna bisa mematikan efeknya selagi GSAP dimuat
        if (suasanaAwal() === "tenang") return;
        gsap.registerPlugin(ScrollTrigger);

        // Fase awal: siang. ScrollTrigger di bawah langsung menimpanya dengan
        // nilai yang sesuai posisi scroll nyata.
        apply(ARC_BOUNDS.day);

        const ctx = gsap.context(() => {
          const section = pinTargetId
            ? document.getElementById(pinTargetId)
            : null;

          /**
           * Pin hanya dipasang kalau seksi senja muat dalam satu layar.
           * Kalau isi seksi lebih tinggi dari viewport, mem-pin justru
           * menyembunyikan bagian bawahnya — seksi dibiarkan berjalan biasa.
           * Syaratnya deklaratif supaya ikut dievaluasi ulang saat resize.
           *
           * Isi seksi dipadatkan lewat CSS pada viewport pendek (lihat
           * `@media (min-width: 1024px) and (max-height: 860px)` di
           * globals.css), jadi laptop 1024x768 dan 1280x720 tetap dapat efek
           * pin-nya. Sisa syarat tinggi di bawah cuma jaring pengaman.
           */
          const mm = gsap.matchMedia();
          let pin: ScrollTrigger | undefined;

          mm.add("(min-width: 1024px) and (min-height: 640px)", () => {
            if (!section) return;
            if (section.offsetHeight > window.innerHeight - 12) return;
            pin = ScrollTrigger.create({
              trigger: section,
              start: "top top",
              end: () => `+=${Math.round(window.innerHeight * 0.85)}`,
              pin: true,
              pinSpacing: true,
              anticipatePin: 1,
              invalidateOnRefresh: true,
            });
            return () => {
              pin?.kill();
              pin = undefined;
            };
          });

          /**
           * Posisi seksi di dokumen, dihitung ulang setiap saat.
           *
           * Setelah seksi di-pin, GSAP membungkusnya dengan `.pin-spacer`, dan
           * `offsetTop` elemen yang dipin jadi 0. Karena itu posisinya dibaca
           * dari pembungkusnya lewat getBoundingClientRect + scrollY.
           */
          const posisiDokumen = (el: HTMLElement) => {
            const bungkus =
              el.parentElement?.classList.contains("pin-spacer") === true
                ? el.parentElement
                : el;
            return bungkus.getBoundingClientRect().top + window.scrollY;
          };

          /** Jarak scroll dokumen. */
          const jarakScroll = () =>
            Math.max(
              1,
              document.documentElement.scrollHeight - window.innerHeight,
            );

          /** Top seksi malam — jangkar tengah busur. */
          const topMalam = () => {
            const malam = malamTargetId
              ? document.getElementById(malamTargetId)
              : null;
            return malam
              ? posisiDokumen(malam)
              : document.documentElement.scrollHeight;
          };

          /* Empat jangkar busur, semuanya diukur dari dokumen nyata. */
          const P_SENJA = 0.5; // progress saat seksi senja selesai mengisi layar
          const P_LANDAI = 0.6; // ujung ruas landai di paruh pertama
          const P_MASUK = 0.78; // progress saat seksi malam mulai masuk layar
          const X_PENUH = 0.82; // progress malam penuh, dalam fraksi jarak scroll

          /**
           * Panjang masa tampil seksi senja, dalam piksel scroll.
           *
           * Di-pin: seluruh masa pin. Tanpa pin: satu layar (isinya yang lebih
           * tinggi dari viewport tetap dihitung satu layar, karena setelah itu
           * seksi sudah lewat).
           */
          const masaTampilSenja = () => {
            if (!section) return 0;
            return pin
              ? window.innerHeight * 0.85
              : Math.min(section.offsetHeight, window.innerHeight);
          };

          /**
           * Fraksi scroll tempat seksi senja selesai mengisi layar — di situlah
           * busur mencapai senja penuh (P_SENJA). Diukur dari dokumen nyata,
           * bukan dipaku, supaya busur tetap menempel pada seksi itu walau
           * tinggi halaman berubah.
           *
           * Dikurung di [0.06, 0.45]: batas bawah menjaga pembagian tetap sah
           * di halaman yang sangat pendek, batas atas menjaga ruas pertama
           * tidak sampai menelan jangkar malam.
           */
          const xSenja = () => {
            if (!section) return 0.12;
            const x =
              (posisiDokumen(section) + masaTampilSenja()) / jarakScroll();
            return Math.min(0.45, Math.max(0.06, x));
          };

          /**
           * Fraksi scroll tempat seksi malam menyentuh dasar viewport.
           * Dikurung supaya halaman yang sangat pendek atau sangat panjang
           * tidak membuat busur terbalik atau habis di satu titik, dan supaya
           * ia selalu menyisakan jarak dari seksi senja.
           */
          const xMasukMalam = () => {
            const x = (topMalam() - window.innerHeight) / jarakScroll();
            return Math.min(0.85, Math.max(xSenja() + 0.08, x));
          };

          /**
           * Ujung ruas landai: 72 persen jalan dari senja ke masuk-malam.
           *
           * Angka 72 persen dipilih supaya progress di 50 persen scroll tetap
           * 0.58–0.59 di semua viewport — sama seperti sebelum ruas 3 dan 4
           * dirapatkan. Dengan begitu paruh pertama halaman tidak ikut
           * menggelap saat narasi malam ditarik maju.
           */
          const xLandai = () => xSenja() + (xMasukMalam() - xSenja()) * 0.72;

          /** Titik malam penuh; mundur kalau seksi malam ternyata jauh ke bawah. */
          const xPenuh = () => Math.max(X_PENUH, xMasukMalam() + 0.06);

          /**
           * Progress busur pada satu posisi scroll.
           *
           * Dihitung sendiri dari posisi scroll, bukan diserahkan ke empat
           * ScrollTrigger terpisah: `onRefresh` sebuah trigger juga menyala
           * saat scroll berada di luar rentangnya, dan nilai batas segmen
           * berikutnya akan menimpa nilai segmen sebelumnya — halaman yang
           * baru dibuka di atas akan tampil senja.
           */
          const hitungBusur = (y: number) => {
            const xs = xSenja();
            const xl = xLandai();
            const xm = xMasukMalam();
            const xp = xPenuh();
            const x = y / jarakScroll();
            const p =
              x <= xs
                ? (x / xs) * P_SENJA
                : x <= xl
                  ? P_SENJA + ((x - xs) / (xl - xs)) * (P_LANDAI - P_SENJA)
                  : x <= xm
                    ? P_LANDAI + ((x - xl) / (xm - xl)) * (P_MASUK - P_LANDAI)
                    : x <= xp
                      ? P_MASUK + ((x - xm) / (xp - xm)) * (1 - P_MASUK)
                      : 1;
            return Math.min(reach, Math.max(0, p));
          };

          /**
           * Seberapa nyala lampu dalam seksi senja, 0 → 1 selama seksi itu
           * mengisi layar. Di-pin: seluruh masa pin (0 saat seksi masuk,
           * 1 tepat saat pin lepas). Tanpa pin: satu layar.
           */
          const lampuNilai = (y: number) => {
            if (!section) return 0;
            const awal = posisiDokumen(section);
            const akhir = awal + masaTampilSenja();
            if (akhir <= awal) return 1;
            return Math.min(1, Math.max(0, (y - awal) / (akhir - awal)));
          };

          const tulis = (y: number) => {
            const p = hitungBusur(y);
            apply(p);
            // titik lampu dikendalikan masa tampil seksi senja, bukan busur;
            // kalau seksi senja tidak ada, jatuh ke nilai busur
            const lamp = section ? lampuNilai(y) : sampleArc(p).lamp;
            root.style.setProperty("--lampu-nyala", lamp.toFixed(3));
          };

          ScrollTrigger.create({
            trigger: document.documentElement,
            start: "top top",
            end: () => jarakScroll(),
            scrub: 1,
            invalidateOnRefresh: true,
            onRefresh: (self) => tulis(self.scroll()),
            onUpdate: (self) => tulis(self.scroll()),
          });
        });

        if (cancelled || milik !== token) {
          ctx.revert();
          return;
        }
        cleanup = () => ctx.revert();
      } catch (error) {
        // Tanpa GSAP halaman tetap terbaca: latar berhenti di fase siang.
        console.warn("Pergeseran cahaya dimatikan:", error);
      }
    };

    /**
     * Satu-satunya pintu masuk: baca pilihan efektif, lalu pasang atau lepas.
     * Dipanggil saat mount dan setiap kali saklar footer diubah.
     */
    const terapkan = () => {
      const tenang = suasanaAwal() === "tenang";
      root.dataset.suasana = tenang ? "tenang" : "bergerak";

      // penanda preferensi sistem, dipakai untuk memeriksa; pilihan pengguna
      // sendiri dicatat di data-suasana
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        root.dataset.lightMotion = "reduced";
      } else {
        delete root.dataset.lightMotion;
      }

      if (tenang) {
        lepas();
        pakuTenang();
      } else {
        void pasang();
      }
    };

    terapkan();
    window.addEventListener(EVENT_SUASANA, terapkan);

    return () => {
      cancelled = true;
      window.removeEventListener(EVENT_SUASANA, terapkan);
      lepas();
    };
  }, [reach, pinTargetId, malamTargetId]);

  return (
    <div className="arc" aria-hidden="true">
      {/*
        Tiga lapisan tetap — urutannya dibalik supaya paling gelap di bawah dan
        paling terang di atas. Yang dibawa tiap lapisan sekarang hanya pendarnya
        sendiri (radial matahari + lampu dalam, lihat .arc__layer::before/::after
        di app/globals.css); warna bidangnya tidak lagi dari sini.

        Sebabnya: warna bidang dulu hasil tumpukan opacity antar warna fase,
        yang matematisnya sama dengan lerp sRGB. Di ruas senja → malam lerp itu
        melewati abu-kusam (lihat ARC_BRIDGE di lib/lightPhases.ts). Sekarang
        bidang halaman datang dari --arc-surface, satu warna yang dihitung
        `sampleArc` lewat jembatan hangat, jadi jalurnya bisa perseptual tanpa
        mengubah warna ketiga fase.
      */}
      {[...lightPhases].reverse().map((phase) => (
        <div
          key={phase.id}
          className={`arc__layer arc__layer--${phase.id}`}
          style={
            {
              opacity: `var(--arc-layer-${phase.id})`,
              "--layer-glow": phase.glow,
              "--layer-glow-x": `${phase.glowX}%`,
              "--layer-glow-y": `${phase.glowY}%`,
              "--layer-glow-alpha": phase.glowAlpha,
              "--layer-lamp": phase.lamp,
              "--layer-lamp-alpha": phase.lampAlpha,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
