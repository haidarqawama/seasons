import type { Metadata } from "next";

import SinematikScene from "./SinematikScene";

export const metadata: Metadata = {
  title: "Varian Sinematik — Seasons Coffee Malang",
  description:
    "Eksplorasi arah sinematik: ruangan gelap-hangat, satu berkas cahaya jendela yang bergerak saat scroll dari pukul 10.00 sampai 01.00.",
};

export default function SinematikPage() {
  return <SinematikScene />;
}
