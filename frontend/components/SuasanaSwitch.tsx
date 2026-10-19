"use client";

import { useEffect, useState } from "react";

import { ARC_BOUNDS } from "@/lib/lightPhases";

/**
 * Saklar manual "efek suasana" untuk footer.
 *
 * Efek suasana = pergeseran cahaya halaman dari siang ke malam, yang
 * digerakkan components/DayArc.tsx lewat --arc-progress. Saklar ini
 * mematikannya sepenuhnya: halaman dikunci di fase senja, tanpa pergeseran
 * dan tanpa pin, persis seperti perilaku prefers-reduced-motion.
 *
 * Kenapa fase senja, bukan siang: paruh atas halaman tetap terang, sementara
 * paruh bawah tidak menabrak naskahnya sendiri — seksi "Malam"
 * (22.00 – 23.00) tidak masuk akal kalau latarnya dipaksa siang.
 *
 * Pilihan disimpan di localStorage supaya bertahan setelah reload, dan
 * prefers-reduced-motion dipakai sebagai default awal kalau pengguna belum
 * pernah memilih. Kalau pengguna sudah memilih, pilihannya yang menang —
 * termasuk bila dia memilih menyalakan kembali efeknya.
 *
 * Tiga tempat menetapkan penanda yang sama supaya tidak pernah ada jeda
 * terang: skrip inline di <head> (app/layout.tsx) memasangnya sebelum paint
 * pertama, fungsi `tanamPenanda` di bawah memasangnya begitu tombol ditekan,
 * dan DayArc memasangnya lagi setelah busurnya siap. Nilainya harus sama:
 * atribut data-suasana di <html> plus --arc-progress = ARC_BOUNDS.dusk.
 *
 * localStorage bisa diblokir (mode privat, kebijakan situs), jadi semua akses
 * dibungkus try/catch: gagal menyimpan tetap boleh berjalan untuk sesi ini.
 */

export const KUNCI_SUASANA = "seasons:suasana";
export const EVENT_SUASANA = "seasons:suasana-berubah";

export type Suasana = "bergerak" | "tenang";

/** Pilihan tersimpan pengguna, atau null kalau belum pernah memilih. */
export function suasanaTersimpan(): Suasana | null {
  try {
    const nilai = window.localStorage.getItem(KUNCI_SUASANA);
    return nilai === "tenang" || nilai === "bergerak" ? nilai : null;
  } catch {
    return null;
  }
}

/** Pilihan efektif: tersimpan dulu, baru preferensi sistem. */
export function suasanaAwal(): Suasana {
  const tersimpan = suasanaTersimpan();
  if (tersimpan) return tersimpan;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ? "tenang"
    : "bergerak";
}

/**
 * Tanam penanda mode tenang langsung di <html>, tanpa menunggu DayArc.
 *
 * Dipakai tombol footer: begitu ditekan, halaman langsung terkunci di senja
 * walau busur GSAP belum sempat dipasang. DayArc menimpa nilai yang sama
 * beberapa milidetik kemudian, jadi tidak ada kedipan balik.
 */
export function tanamPenanda(nilai: Suasana) {
  const akar = document.documentElement;
  akar.dataset.suasana = nilai;
  if (nilai === "tenang") {
    akar.style.setProperty("--arc-progress", String(ARC_BOUNDS.dusk));
  }
}

/** Simpan pilihan dan beri tahu DayArc tanpa perlu reload. */
export function setSuasana(nilai: Suasana) {
  try {
    window.localStorage.setItem(KUNCI_SUASANA, nilai);
  } catch {
    // diabaikan: efeknya tetap jalan untuk sesi ini
  }
  tanamPenanda(nilai);
  window.dispatchEvent(
    new CustomEvent<Suasana>(EVENT_SUASANA, { detail: nilai }),
  );
}

export default function SuasanaSwitch() {
  // Nilai sebenarnya baru bisa dibaca setelah mount (localStorage dan
  // matchMedia tidak ada saat SSR). Sebelum itu tombol tampil "nyala",
  // karena itu kondisi default di CSS.
  const [tenang, setTenang] = useState(false);

  useEffect(() => {
    setTenang(suasanaAwal() === "tenang");
  }, []);

  const ubah = () => {
    const berikutnya: Suasana = tenang ? "bergerak" : "tenang";
    setTenang(berikutnya === "tenang");
    setSuasana(berikutnya);
  };

  return (
    <button
      type="button"
      role="switch"
      aria-checked={!tenang}
      className="saklar"
      onClick={ubah}
    >
      <span className="saklar__trek" aria-hidden="true">
        <span className="saklar__kenop" />
      </span>
      <span className="saklar__teks">Efek suasana</span>
      <span className="saklar__nilai">{tenang ? "mati" : "nyala"}</span>
    </button>
  );
}
