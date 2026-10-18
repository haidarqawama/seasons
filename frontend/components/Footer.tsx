import Image from "next/image";

import { PixelRidge } from "@/components/Ornaments";
import { PixelIcon, type IconName } from "@/components/PixelIcons";
import { cafe } from "@/lib/menu";

const quickLinks = [
  { href: "#menu", label: "Menu" },
  { href: "#tentang", label: "Tentang" },
  { href: "#proses", label: "Proses" },
  { href: "#galeri", label: "Galeri" },
  { href: "#lokasi", label: "Lokasi" },
];

const socials: Array<{
  href: string;
  label: string;
  icon: IconName;
  lowerCase?: boolean;
}> = [
  {
    href: cafe.instagram,
    label: cafe.instagramHandle,
    icon: "instagram",
    lowerCase: true,
  },
  { href: cafe.grabfood, label: "GrabFood", icon: "bag" },
  { href: cafe.maps, label: "Google Maps", icon: "pin" },
];

export default function Footer() {
  return (
    <footer className="on-ink relative overflow-hidden bg-ink text-cream">
      <PixelRidge
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-24 w-full text-ink-2 opacity-70 lg:h-32"
      />

      <div className="relative z-10 mx-auto max-w-[1440px] px-5 pt-20 pb-8 sm:px-8 lg:px-14 lg:pt-24">
        <div className="grid gap-x-10 gap-y-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <Image
              src="/logo/putih.png"
              alt="Logo Seasons Coffee Malang"
              width={200}
              height={200}
              className="h-14 w-14 object-contain"
            />
            <p className="font-pixel mt-6 text-[0.95rem] leading-[1.6] text-cream">
              SEASONS COFFEE MALANG
            </p>
            <p className="mt-5 max-w-[30ch] text-[0.9rem] leading-[1.8] text-cream/70">
              “{cafe.tagline}”
            </p>
          </div>

          <nav
            aria-label="Navigasi footer"
            className="border-t border-cream/25 pt-6 lg:col-span-2 lg:col-start-6"
          >
            <p className="label text-cream/60">Mau ke mana</p>
            <ul className="mt-5 space-y-3">
              {quickLinks.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    className="sweep label cursor-pointer text-cream/80 transition-colors duration-200 hover:text-cream"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="border-t border-cream/25 pt-6 lg:col-span-2">
            <p className="label text-cream/60">Terhubung</p>
            <ul className="mt-5 space-y-3">
              {socials.map((social) => (
                <li key={social.label}>
                  <a
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="label flex cursor-pointer items-center gap-2.5 text-cream/80 transition-colors duration-200 hover:text-cream"
                  >
                    <PixelIcon
                      name={social.icon}
                      className="h-4 w-4 shrink-0 text-terra"
                    />
                    <span className={social.lowerCase ? "normal-case" : undefined}>
                      {social.label}
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="border-t border-cream/25 pt-6 lg:col-span-3 lg:col-start-10">
            <p className="label text-cream/60">Belum sempat mampir?</p>
            <p className="mt-5 text-[0.9rem] leading-[1.75] text-cream/70">
              Pesan dari rumah aja, kami kirim lewat GrabFood.
            </p>
            <a
              href={cafe.grabfood}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 flex items-center justify-between gap-4 border border-cream/30 px-4 py-3.5 transition-colors duration-200 hover:border-cream hover:bg-cream/5"
            >
              <span className="label text-cream/85">Buka GrabFood</span>
              <PixelIcon name="arrowUpRight" className="h-4 w-4 text-terra" />
            </a>
          </div>
        </div>

        <div className="mt-20 grid gap-x-10 gap-y-4 border-t border-cream/20 pt-7 lg:mt-28 lg:grid-cols-12">
          <p className="label text-cream/75 lg:col-span-4">
            © {new Date().getFullYear()} Seasons Coffee Malang
          </p>
          <p className="label normal-case text-cream/75 lg:col-span-3">
            {cafe.instagramHandle}
          </p>
          <p className="label text-cream/75 lg:col-span-3">
            Jl. Srikaya No. 5
          </p>
          <p className="label lg:col-span-2">Klojen · Malang</p>
        </div>
      </div>
    </footer>
  );
}
