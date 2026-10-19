"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";

import { cafe } from "@/lib/menu";

const navLinks = [
  { href: "#menu", label: "Menu" },
  { href: "#tentang", label: "Tentang" },
  { href: "#proses", label: "Proses" },
  { href: "#galeri", label: "Galeri" },
  { href: "#lokasi", label: "Lokasi" },
];

/**
 * Kepala halaman tetap.
 *
 * Sisa bahasa pixel dibuang dari sini: nama brand tidak lagi memakai
 * `--font-pixel`, panel menu ponsel tidak lagi bertekstur scanline dan garis
 * kolom, ikon pixel diganti tanda panah 1px, dan tombol "Pesan" memakai kelas
 * tombol kertas (`.tombol--solid`) — bukan warna terra hardcode.
 */
export default function Navbar() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-ink/15 bg-paper text-ink">
      <nav
        aria-label="Navigasi utama"
        className="mx-auto flex h-[72px] max-w-[1440px] items-center justify-between gap-5 px-5 sm:px-8 lg:px-14"
      >
        <Link
          href="#top"
          aria-label="Seasons Coffee Malang — ke atas halaman"
          className="flex items-center gap-3"
        >
          <Image
            src="/logo/hijau.png"
            alt="Logo Seasons Coffee Malang"
            width={160}
            height={160}
            priority
            className="h-9 w-9 object-contain lg:h-10 lg:w-10"
          />
          <span className="hidden leading-tight sm:block">
            <span className="nav-merek block">Seasons</span>
            <span className="label block text-[0.6875rem] opacity-75">
              Malang · Klojen
            </span>
          </span>
        </Link>

        <ul className="hidden items-center gap-8 md:flex">
          {navLinks.map((link) => (
            <li key={link.href}>
              <a
                href={link.href}
                className="label sweep cursor-pointer opacity-80 transition-opacity duration-200 hover:opacity-100"
              >
                {link.label}
              </a>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-3">
          <a
            className="tombol tombol--nav tombol--solid hidden md:inline-flex"
            href={cafe.grabfood}
            target="_blank"
            rel="noopener noreferrer"
          >
            Pesan
            <span className="tanda-panah" aria-hidden="true" />
          </a>

          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="menu-mobile"
            aria-label={open ? "Tutup menu" : "Buka menu"}
            className="-mr-2 cursor-pointer p-2 md:hidden"
          >
            <span className="relative block h-4 w-7">
              <span
                className={`absolute left-0 block h-[2px] w-full bg-current transition-transform duration-300 ${
                  open ? "top-1/2 rotate-45" : "top-0"
                }`}
              />
              <span
                className={`absolute left-0 block h-[2px] w-full bg-current transition-transform duration-300 ${
                  open ? "top-1/2 -rotate-45" : "top-full"
                }`}
              />
            </span>
          </button>
        </div>
      </nav>

      {open && (
        <div
          id="menu-mobile"
          className="nav-masuk fixed inset-x-0 top-[72px] bottom-0 z-40 overflow-y-auto bg-paper px-5 pt-8 pb-12 text-ink md:hidden"
        >
          <ul>
            {navLinks.map((link, i) => (
              <li
                key={link.href}
                style={{ animationDelay: `${i * 45}ms` }}
                className="nav-masuk border-b border-ink/15"
              >
                <a
                  href={link.href}
                  onClick={() => setOpen(false)}
                  className="flex cursor-pointer items-baseline justify-between gap-4 py-4"
                >
                  <span className="font-display text-[1.35rem] leading-none">
                    {link.label}
                  </span>
                  <span className="nomor">0{i + 1}</span>
                </a>
              </li>
            ))}
          </ul>

          <div className="mt-9 flex flex-col gap-3">
            <a
              className="tombol tombol--solid w-full justify-center"
              href={cafe.grabfood}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setOpen(false)}
            >
              Pesan via GrabFood
              <span className="tanda-panah" aria-hidden="true" />
            </a>

            <a
              className="tombol w-full justify-center"
              href={cafe.instagram}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setOpen(false)}
            >
              DM <span className="normal-case">{cafe.instagramHandle}</span>
            </a>
          </div>

          <p className="label mt-9 opacity-75">
            Buka tiap hari · 10.00 – 01.00 WIB
          </p>
        </div>
      )}
    </header>
  );
}
