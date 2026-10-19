import type { Metadata } from "next";
import { Hanken_Grotesk, IBM_Plex_Mono, Newsreader } from "next/font/google";

import "./globals.css";
// Gaya seksi bawah (jam 19.00 → 01.00). Diimpor setelah globals.css
// supaya bisa menimpa aturan lama tanpa `!important`.
import "./sections.css";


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

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="id"
      className={`${newsreader.variable} ${hanken.variable} ${plexMono.variable}`}
    >
      <body className="antialiased">{children}</body>
    </html>
  );
}
