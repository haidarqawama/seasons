import type { Metadata, Viewport } from "next";
import {
  Caveat,
  Hanken_Grotesk,
  IBM_Plex_Mono,
  Newsreader,
  Outfit,
} from "next/font/google";

import "./globals.css";
// Gaya seksi bawah (jam 19.00 → 01.00). Diimpor setelah globals.css
// supaya bisa menimpa aturan lama tanpa `!important`.
import "./sections.css";
// Pass terakhir: bahasa visual tenang ala % Arabica (ruang lega, tipografi
// besar, garis rambut 1px, tanpa kartu). Diimpor paling akhir agar menang.
import "./arabica.css";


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

// Outfit: grotesk geometris untuk judul bab dan display — meniru huruf tebal
// bulat di buku menu cetak Seasons.
const outfit = Outfit({
  subsets: ["latin"],
  weight: ["400", "600", "700", "800"],
  variable: "--font-outfit",
  display: "swap",
});

// Caveat: sapuan tangan natural untuk satu sapaan pembuka, seperti tulisan
// "Welcome to Seasons" di halaman depan buku menu.
const caveat = Caveat({
  subsets: ["latin"],
  weight: ["400", "600"],
  variable: "--font-caveat",
  display: "swap",
});

// Warna status bar / area luar halaman di iOS Safari; disamakan dengan
// kertas halaman (--paper) lalu diperbarui mengikuti ambient dari page.tsx.
export const viewport: Viewport = {
  themeColor: "#fdf6ed",
  viewportFit: "cover",
};

export const metadata: Metadata = {
  title: "Seasons Coffee",
  icons: { icon: "/favicon.png" },
  openGraph: {
    title: "Seasons Coffee",
    type: "website",
    locale: "id_ID",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="id"
      className={`${newsreader.variable} ${hanken.variable} ${plexMono.variable} ${outfit.variable} ${caveat.variable}`}
      suppressHydrationWarning
    >
      <body className="antialiased">{children}</body>
    </html>
  );
}
