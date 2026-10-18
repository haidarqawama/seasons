"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";

import { PixelIcon } from "@/components/PixelIcons";
import { cafe } from "@/lib/menu";

const navLinks = [
  { href: "#menu", label: "Menu" },
  { href: "#tentang", label: "Tentang" },
  { href: "#proses", label: "Proses" },
  { href: "#galeri", label: "Galeri" },
  { href: "#lokasi", label: "Lokasi" },
];

export default function Navbar() {
  const [solid, setSolid] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 border-b transition-colors duration-300 ${
        solid
          ? "border-ink/15 bg-paper/95 text-ink backdrop-blur-md"
          : "border-cream/20 text-cream"
      }`}
    >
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
            src={solid ? "/logo/hijau.png" : "/logo/putih.png"}
            alt="Logo Seasons Coffee Malang"
            width={160}
            height={160}
            priority
            className="h-9 w-9 object-contain lg:h-10 lg:w-10"
          />
          <span className="hidden leading-tight sm:block">
            <span className="font-pixel block text-[0.72rem] tracking-[0.08em]">
              SEASONS
            </span>
            <span className="label block text-[0.55rem] opacity-70">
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
            href={cafe.grabfood}
            target="_blank"
            rel="noopener noreferrer"
            data-magnetic
            className="label hidden items-center gap-2 bg-terra px-5 py-3 text-ink transition-colors duration-200 hover:bg-terra-deep md:inline-flex"
          >
            Pesan
            <PixelIcon name="arrowUpRight" className="h-3.5 w-3.5" />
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
          className="nav-panel-in scanlines col-lines fixed inset-x-0 top-[72px] bottom-0 z-40 overflow-y-auto bg-ink px-5 pt-8 pb-12 text-cream md:hidden"
        >
          <ul className="relative">
            {navLinks.map((link, i) => (
              <li
                key={link.href}
                style={{ animationDelay: `${i * 45}ms` }}
                className="nav-panel-in border-b border-cream/20"
              >
                <a
                  href={link.href}
                  onClick={() => setOpen(false)}
                  className="flex cursor-pointer items-baseline justify-between gap-4 py-4"
                >
                  <span className="font-pixel text-[1.35rem] leading-none">
                    {link.label}
                  </span>
                  <span className="label text-terra">
                    0{i + 1}
                  </span>
                </a>
              </li>
            ))}
          </ul>

          <div className="relative mt-9 flex flex-col gap-3">
            <a
              href={cafe.grabfood}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setOpen(false)}
              className="label flex items-center justify-center gap-2 bg-terra py-4 text-ink"
            >
              Pesan via GrabFood
              <PixelIcon name="arrowUpRight" className="h-3.5 w-3.5" />
            </a>
            <a
              href={cafe.instagram}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setOpen(false)}
              className="label flex items-center justify-center gap-2 border border-cream/35 py-4 text-cream transition-colors duration-200 hover:border-cream"
            >
              <PixelIcon name="instagram" className="h-4 w-4" />
              <span className="normal-case">{cafe.instagramHandle}</span>
            </a>
          </div>

          <p className="label relative mt-9 text-cream/70">
            Buka tiap hari · 10.00 – 01.00 WIB
          </p>
        </div>
      )}
    </header>
  );
}
