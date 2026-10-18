import Image from "next/image";

import {
  DoodleBag,
  DoodleInstagram,
  DoodlePin,
  DoodleStar,
} from "@/components/Doodles";
import { cafe } from "@/lib/menu";

const socials = [
  {
    href: cafe.instagram,
    label: `Instagram ${cafe.instagramHandle}`,
    Icon: DoodleInstagram,
  },
  { href: cafe.grabfood, label: "GrabFood", Icon: DoodleBag },
  { href: cafe.maps, label: "Google Maps", Icon: DoodlePin },
];

export default function Footer() {
  return (
    <footer className="grain relative overflow-hidden bg-ink pt-20 pb-10 text-cream">
      <div className="relative mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-14">
        <div className="flex flex-col gap-12 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <Image
              src="/logo/putih.png"
              alt="Logo Seasons Coffee Malang"
              width={200}
              height={200}
              className="h-20 w-20 object-contain"
            />
            <p className="display mt-6 max-w-[22ch] text-[1.7rem] leading-snug italic">
              {cafe.tagline}
            </p>
            <p className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.92rem] leading-relaxed text-cream/75">
              Sampai ketemu di Jl. Srikaya.
              <span className="hand rotate-[-1.5deg] text-[1.25rem] text-terra">
                kami tunggu, ya!
              </span>
            </p>
            <p className="mt-2 max-w-[34ch] text-[0.92rem] leading-relaxed text-cream/75">
              Kalau tidak sempat mampir, pesan aja dari rumah.
            </p>
          </div>

          <div className="flex flex-col gap-10 sm:flex-row sm:gap-16">
            <nav aria-label="Navigasi footer">
              <p className="eyebrow text-cream/60">Mau ke mana</p>
              <ul className="mt-5 space-y-3">
                {[
                  { href: "#menu", label: "Menu" },
                  { href: "#tentang", label: "Tentang" },
                  { href: "#fasilitas", label: "Fasilitas" },
                  { href: "#lokasi", label: "Lokasi" },
                ].map((l) => (
                  <li key={l.href}>
                    <a
                      href={l.href}
                      className="sweep cursor-pointer text-[0.9rem] text-cream/85"
                    >
                      {l.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>

            <div>
              <p className="eyebrow text-cream/60">Tetap terhubung</p>
              <ul className="mt-5 space-y-3">
                {socials.map(({ href, label, Icon }) => (
                  <li key={label}>
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex cursor-pointer items-center gap-2.5 text-[0.9rem] text-cream/85 transition-colors duration-200 hover:text-terra"
                    >
                      <Icon className="h-5 w-5 shrink-0" />
                      {label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <p className="eyebrow text-cream/60">Mampir ke sini</p>
              <address className="mt-5 space-y-1 text-[0.9rem] leading-[1.8] text-cream/85 not-italic">
                {cafe.addressLines.map((line) => (
                  <span key={line} className="block">
                    {line}
                  </span>
                ))}
              </address>
              <p className="mt-3 text-[0.85rem] text-terra">{cafe.hours}</p>
            </div>
          </div>
        </div>

        <div className="mt-16 flex flex-col gap-3 border-t border-cream/15 pt-7 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[0.78rem] text-cream/65">
            © {new Date().getFullYear()} {cafe.name}. Hak cipta dilindungi.
          </p>
          <p className="eyebrow flex items-center gap-2 text-cream/55">
            Klojen · Kota Malang
            <DoodleStar className="h-3.5 w-3.5 text-terra/70" />
          </p>
        </div>
      </div>
    </footer>
  );
}
