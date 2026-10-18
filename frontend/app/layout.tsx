import type { Metadata } from "next";
import { Archivo, Silkscreen, Space_Mono } from "next/font/google";

import "./globals.css";

// Silkscreen: pixel/bitmap. Dipakai HANYA untuk judul singkat, nama menu,
// nomor section, dan tombol — tidak untuk paragraf.
const silkscreen = Silkscreen({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-silkscreen",
  display: "swap",
});

// Space Mono: label monospace untuk meta, kategori, nomor, dan tombol.
const spaceMono = Space_Mono({
  subsets: ["latin"],
  weight: ["400", "700"],
  style: ["normal", "italic"],
  variable: "--font-space-mono",
  display: "swap",
});

// Archivo: grotesque netral untuk seluruh isi bacaan.
const archivo = Archivo({
  subsets: ["latin"],
  variable: "--font-archivo",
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
      className={`${silkscreen.variable} ${spaceMono.variable} ${archivo.variable}`}
    >
      <body className="antialiased">{children}</body>
    </html>
  );
}
