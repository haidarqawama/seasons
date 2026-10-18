import Image from "next/image";

import { cafe } from "@/lib/menu";

function IgIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-4 w-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
      <circle cx="12" cy="12" r="3.8" />
      <circle cx="17.2" cy="6.8" r="0.9" fill="currentColor" stroke="none" />
    </svg>
  );
}

function BagIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-4 w-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M5.5 8h13l-1.2 11.5H6.7L5.5 8z" />
      <path d="M9 8V6.5a3 3 0 0 1 6 0V8" />
    </svg>
  );
}

function PinIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-4 w-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 21s6.5-5.6 6.5-10.2A6.5 6.5 0 0 0 5.5 10.8C5.5 15.4 12 21 12 21z" />
      <circle cx="12" cy="10.5" r="2.4" />
    </svg>
  );
}

const socials = [
  { href: cafe.instagram, label: `Instagram ${cafe.instagramHandle}`, Icon: IgIcon },
  { href: cafe.grabfood, label: "GrabFood", Icon: BagIcon },
  { href: cafe.maps, label: "Google Maps", Icon: PinIcon },
];

export default function Footer() {
  return (
    <footer className="grain relative overflow-hidden bg-ink pt-20 pb-10 text-cream">
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-14">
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
            <p className="mt-4 max-w-[34ch] text-[0.92rem] leading-relaxed text-cream/75">
              Sampai ketemu di Jl. Srikaya. Kalau tidak sempat mampir, pesan aja
              dari rumah.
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
                      <Icon />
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
              <p className="mt-3 text-[0.85rem] text-terra">
                {cafe.hours}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-16 flex flex-col gap-3 border-t border-cream/15 pt-7 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[0.78rem] text-cream/65">
            © {new Date().getFullYear()} {cafe.name}. Hak cipta dilindungi.
          </p>
          <p className="eyebrow text-cream/55">Klojen · Kota Malang</p>
        </div>
      </div>
    </footer>
  );
}
