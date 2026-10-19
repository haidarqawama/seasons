import type { Metadata } from "next";
import { Hanken_Grotesk, IBM_Plex_Mono, Newsreader } from "next/font/google";

import "./globals.css";
// Gaya seksi bawah (jam 19.00 → 01.00). Diimpor setelah globals.css
// supaya bisa menimpa aturan lama tanpa `!important`.
import "./sections.css";

import { ARC_BOUNDS } from "@/lib/lightPhases";

// Newsreader: serif humanis dengan optical size. Dipakai untuk nama brand,
// judul seksi, nama item menu, dan kutipan buku tamu. Italic-nya sanggup
// membawa suara pemilik tanpa jatuh ke font script.
const newsreader = Newsreader({
  subsets: ["latin"],
  style: ["normal", "italic"],
  axes: ["opsz"],
  variable: "--font-newsreader",
  display: "swap",
});

// Hanken Grotesk: teks isi dan label. Grotesk tenang, tidak sekeras Inter.
const hanken = Hanken_Grotesk({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  variable: "--font-hanken",
  display: "swap",
});

// IBM Plex Mono: hanya nomor item, harga, jam, kode nota, dan label
// uppercase kecil. Tidak dipakai sebagai display.
const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-plex-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Seasons Coffee Malang — Ngopi enak, cukup di dekatmu",
  description:
    "Coffee shop di Klojen, Malang. Buka setiap hari 10.00–01.00 WIB, indoor smoking area, ramah WFH, dan kopi signature Kosu OG. Order via GrabFood atau DM Instagram.",
  icons: { icon: "/favicon.png" },
  openGraph: {
    title: "Seasons Coffee Malang",
    description:
      "Whatever the seasons, we create a reason. Buka 10.00–01.00 WIB di Jl. Srikaya No. 5, Klojen, Malang.",
    type: "website",
    locale: "id_ID",
  },
};

/**
 * Skrip kecil di <head>: memasang penanda "mode tenang" sebelum paint
 * pertama.
 *
 * Tanpa ini, pilihan pengguna baru terbaca 10–52 ms setelah paint pertama —
 * halaman tampil terang sekejap lalu lompat ke senja. Untuk fitur yang justru
 * dimaksudkan mengurangi cahaya, kedipan itu kontraproduktif.
 *
 * Isinya sengaja cuma penanda: atribut data-suasana di <html> dan nilai awal
 * --arc-progress. Rumus busur tetap satu tempat — lib/lightPhases.ts dan
 * components/DayArc.tsx. Terjemahan penanda jadi fase senja ada di
 * globals.css (html[data-suasana="tenang"]), dan DayArc menimpanya dengan
 * nilai yang sama begitu halaman hidup.
 *
 * Kalau localStorage kosong, tidak bisa dibaca, atau isinya bukan salah satu
 * pilihan yang dikenal (mode privat, cookie mati), halaman jatuh ke perilaku
 * normal: fase siang, mode nyala. Preferensi sistem dipakai sebagai default
 * kalau pengguna belum pernah memilih — sama dengan suasanaAwal() di
 * components/SuasanaSwitch.tsx.
 *
 * Catatan: kunci "seasons:suasana" ditulis literal karena layout ini server
 * component dan KUNCI_SUASANA hidup di modul client. Nilainya harus sama.
 */
const SKRIP_SUASANA = [
  "(function(){try{",
  'var k="seasons:suasana";',
  "var s=null;",
  "try{s=window.localStorage.getItem(k)}catch(e){s=null}",
  'if(s!=="tenang"&&s!=="bergerak"){s=null}',
  "var tenang=false;",
  'if(s){tenang=s==="tenang"}else{',
  'try{tenang=window.matchMedia("(prefers-reduced-motion: reduce)").matches}catch(e){tenang=false}',
  "}",
  "if(!tenang){return}",
  "var akar=document.documentElement;",
  'akar.setAttribute("data-suasana","tenang");',
  `akar.style.setProperty("--arc-progress","${ARC_BOUNDS.dusk}");`,
  "}catch(e){}})();",
].join("");

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    // suppressHydrationWarning: skrip di bawah mengubah atribut <html> sebelum
    // React sempat hydrate, jadi markup server dan DOM memang beda di situ.
    // Tanpa ini React mengeluh; atributnya sendiri dibiarkan apa adanya.
    <html
      lang="id"
      className={`${newsreader.variable} ${hanken.variable} ${plexMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: SKRIP_SUASANA }} />
      </head>
      <body className="antialiased">{children}</body>
    </html>
  );
}
