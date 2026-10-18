import type { Metadata } from "next";
import { Caveat, Fraunces, Plus_Jakarta_Sans } from "next/font/google";

import "./globals.css";

// Fraunces: serif hangat dengan optical size & soft feel — ramah, bukan boutique.
const fraunces = Fraunces({
  subsets: ["latin"],
  axes: ["opsz", "SOFT"],
  style: ["normal", "italic"],
  variable: "--font-fraunces",
  display: "swap",
});

// Plus Jakarta Sans: sans netral friendly untuk body sehari-hari.
const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});

// Caveat: tulisan tangan untuk aksen singkat (catatan kecil, label, komentar).
const caveat = Caveat({
  subsets: ["latin"],
  variable: "--font-caveat",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Seasons Coffee Malang — Ngopi Enak, Cukup di Dekatmu",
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
      className={`${fraunces.variable} ${jakarta.variable} ${caveat.variable}`}
    >
      <body className="antialiased">{children}</body>
    </html>
  );
}
