"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";

import { DoodleCup, DoodleLeaf, DoodleSpark, DoodleStar } from "@/components/Doodles";
import { cafe } from "@/lib/menu";

const navLinks = [
  { href: "#menu", label: "Menu" },
  { href: "#tentang", label: "Tentang" },
  { href: "#fasilitas", label: "Fasilitas" },
  { href: "#lokasi", label: "Lokasi" },
];

/** Doodle kecil yang menemani tiap baris menu mobile. */
const mobileMarks = [
  <DoodleCup key="cup" className="h-5 w-5" />,
  <DoodleLeaf key="leaf" className="h-5 w-5" />,
  <DoodleStar key="star" className="h-5 w-5" />,
  <DoodleSpark key="spark" className="h-5 w-5" />,
];

export default function Navbar() {
  const [solid, setSolid] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 48);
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
      className={`fixed inset-x-0 top-0 z-50 transition-[background-color,box-shadow] duration-300 ${
        solid
          ? "bg-cream/94 shadow-[0_1px_0_0_rgba(2,50,50,0.12)] backdrop-blur-md"
          : "bg-transparent"
      }`}
    >
      <nav
        aria-label="Navigasi utama"
        className="mx-auto flex h-[72px] max-w-[1440px] items-center justify-between gap-6 px-5 text-ink sm:px-8 lg:px-14"
      >
        <Link
          href="#top"
          className="flex items-center"
          aria-label="Seasons Coffee Malang — ke atas halaman"
        >
          <Image
            src="/logo/hijau.png"
            alt="Logo Seasons Coffee Malang"
            width={132}
            height={132}
            className="h-12 w-12 object-contain lg:h-14 lg:w-14"
          />
        </Link>

        <ul className="hidden items-center gap-9 md:flex">
          {navLinks.map((l) => (
            <li key={l.href}>
              <a
                href={l.href}
                className="sweep cursor-pointer text-[0.8rem] font-semibold tracking-[0.12em] uppercase"
              >
                {l.label}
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
            className="btn-solid pill-hand hidden -rotate-[1.5deg] cursor-pointer bg-terra px-6 py-3 text-[0.72rem] font-semibold tracking-[0.12em] text-ink uppercase transition-[rotate,background-color] duration-200 hover:rotate-0 hover:bg-terra-deep md:inline-block"
          >
            Pesan
          </a>

          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="menu-mobile"
            aria-label={open ? "Tutup menu" : "Buka menu"}
            className="-mr-2 cursor-pointer p-2 md:hidden"
          >
            <span className="relative block h-5 w-7">
              <span
                className={`absolute left-0 block h-px w-full bg-current transition-transform duration-300 ${
                  open ? "top-1/2 rotate-45" : "top-1"
                }`}
              />
              <span
                className={`absolute left-0 block h-px w-full bg-current transition-transform duration-300 ${
                  open ? "top-1/2 -rotate-45" : "top-1/2"
                }`}
              />
            </span>
          </button>
        </div>
      </nav>

      {open && (
        <div
          id="menu-mobile"
          className="nav-panel-in grain fixed inset-x-0 top-[72px] bottom-0 z-40 bg-cream px-5 pt-8 text-ink md:hidden"
        >
          <ul className="flex flex-col gap-2">
            {navLinks.map((l, i) => (
              <li
                key={l.href}
                style={{ animationDelay: `${i * 55}ms` }}
                className="nav-panel-in border-b border-ink/12"
              >
                <a
                  href={l.href}
                  onClick={() => setOpen(false)}
                  className="flex cursor-pointer items-center justify-between py-4"
                >
                  <span className="flex items-center gap-3">
                    <span aria-hidden="true" className="text-terra-ink/80">
                      {mobileMarks[i % mobileMarks.length]}
                    </span>
                    <span className="display text-4xl">{l.label}</span>
                  </span>
                  <span className="hand text-[1.2rem] text-terra-ink">
                    0{i + 1}
                  </span>
                </a>
              </li>
            ))}
          </ul>

          <div className="mt-10 flex flex-col gap-3">
            <a
              href={cafe.grabfood}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setOpen(false)}
              className="btn-solid pill-hand -rotate-[1deg] bg-terra py-4 text-center text-[0.75rem] font-semibold tracking-[0.14em] text-ink uppercase"
            >
              Pesan via GrabFood
            </a>
            <a
              href={cafe.instagram}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setOpen(false)}
              className="pill-hand border-[1.5px] border-ink/30 py-4 text-center text-[0.75rem] font-medium tracking-[0.14em] text-ink uppercase"
            >
              DM Instagram
            </a>
          </div>

          <p className="hand mt-10 rotate-[-1.5deg] text-[1.3rem] text-terra-ink">
            buka tiap hari, 10.00 – 01.00 WIB
          </p>
        </div>
      )}
    </header>
  );
}
