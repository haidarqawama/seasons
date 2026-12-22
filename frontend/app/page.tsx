"use client";

import Image from "next/image";
import Link from "next/link";
import { ViewTransition, useEffect, useState, type MouseEvent } from "react";
import { cafe, reviews } from "@/lib/menu";

const photos = {
  hero: "/editorial/hero.jpg",
  facade: "/editorial/facade.jpg",
  process: "/editorial/process.jpg",
  gallery: "/editorial/gallery.jpg",
  night: "/editorial/night.jpg",
  detail: "/editorial/detail.jpg",
  storefront: "/editorial/storefront.jpg",
};
const mapsUrl = "https://maps.app.goo.gl/NydA4GdXxdSARwV28";
const mapsEmbedUrl = `https://www.google.com/maps?q=Seasons+Malang,+Klojen,+Malang&output=embed&z=17&ll=-7.977399,112.6135296`;

function Reveal({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <div className={`play-reveal ${className}`}>{children}</div>;
}

export default function Home() {
  const [navScrolled, setNavScrolled] = useState(false);

  // Scroll-scrubbed reveal untuk tulisan: bila browser mendukung CSS
  // animation-timeline: view(), animasi berjalan penuh di compositor thread
  // (tanpa jank di mobile touch scroll); JS hanya sebagai fallback.
  useEffect(() => {
    const items = Array.from(
      document.querySelectorAll<HTMLElement>(".playground .play-reveal"),
    );
    if (items.length === 0) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      for (const el of items) el.style.setProperty("--reveal", "1");
      return;
    }
    if (
      typeof CSS !== "undefined" &&
      CSS.supports("animation-timeline", "view()")
    ) {
      return;
    }

    const shiftPx = 48;
    const current = new Map<HTMLElement, number>();
    let bases: { el: HTMLElement; top: number }[] = [];
    let vh = window.innerHeight;
    let vw = window.innerWidth;

    const measure = () => {
      vh = window.innerHeight;
      vw = window.innerWidth;
      const sy = window.scrollY;
      bases = items.map((el) => {
        const prev = current.get(el) ?? 1;
        const shift = (1 - prev) * shiftPx;
        return { el, top: el.getBoundingClientRect().top + sy - shift };
      });
    };

    let frame = 0;
    const update = () => {
      frame = 0;
      if (bases.length === 0) measure();
      const sy = window.scrollY;
      const start = vh * 0.94;
      const end = vh * 0.56;
      const span = Math.max(start - end, 1);

      for (const { el, top } of bases) {
        const rectTop = top - sy;
        const raw = Math.min(Math.max((start - rectTop) / span, 0), 1);
        const eased = raw * raw * (3 - 2 * raw);
        const prev = current.get(el);
        if (prev === undefined || Math.abs(prev - eased) > 0.002) {
          current.set(el, eased);
          el.style.setProperty("--reveal", eased.toFixed(4));
        }
      }
    };

    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const onResize = () => {
      // Abaikan perubahan tinggi kecil akibat address bar mobile naik-turun.
      const nextW = window.innerWidth;
      if (nextW === vw && Math.abs(window.innerHeight - vh) < 140) return;
      measure();
      update();
    };

    measure();
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });
    window.addEventListener("load", onResize);
    const mainEl = document.querySelector<HTMLElement>(".playground main");
    const ro = mainEl ? new ResizeObserver(onResize) : null;
    if (mainEl && ro) ro.observe(mainEl);

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("load", onResize);
      ro?.disconnect();
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    document.body.style.overflow = mobileMenuOpen ? "hidden" : "";
    if (mobileMenuOpen) window.dispatchEvent(new Event("play-ambient-sync"));
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileMenuOpen]);

  // Smooth scrolling ala % Arabica: desktop wheel memakai exponential damping
  // berbasis delta-time (tanpa konflik scroll-behavior: smooth), sedangkan
  // sentuhan mobile dibiarkan memakai momentum native browser agar tanpa delay.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (window.matchMedia("(pointer: coarse)").matches) return;
    let target = window.scrollY;
    let current = window.scrollY;
    let written = window.scrollY;
    let frame = 0;
    let lastTime = 0;
    const max = () =>
      Math.max(document.documentElement.scrollHeight - window.innerHeight, 0);
    const clamp = (v: number) => Math.min(Math.max(v, 0), max());
    const loop = (now: number) => {
      const dt = lastTime ? Math.min((now - lastTime) / 1000, 0.05) : 1 / 60;
      lastTime = now;
      const alpha = 1 - Math.exp(-10.5 * dt);
      current += (target - current) * alpha;
      if (Math.abs(target - current) < 0.35) current = target;
      written = current;
      window.scrollTo({ top: current, behavior: "instant" });
      if (current === target) {
        frame = 0;
        lastTime = 0;
      } else {
        frame = requestAnimationFrame(loop);
      }
    };
    const start = () => {
      if (!frame) {
        lastTime = 0;
        frame = requestAnimationFrame(loop);
      }
    };
    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey) return;
      event.preventDefault();
      const delta =
        event.deltaMode === 1
          ? event.deltaY * 16
          : event.deltaMode === 2
            ? event.deltaY * window.innerHeight
            : event.deltaY;
      target = clamp(target + delta);
      start();
    };
    const onScroll = () => {
      if (frame && Math.abs(window.scrollY - written) <= 2) return;
      if (frame) {
        cancelAnimationFrame(frame);
        frame = 0;
        lastTime = 0;
      }
      current = target = written = window.scrollY;
    };
    const onSync = () => {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      lastTime = 0;
      current = target = written = window.scrollY;
    };
    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("play-scroll-sync", onSync);
    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("play-scroll-sync", onSync);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    const updateNav = () => setNavScrolled(window.scrollY > 24);
    updateNav();
    window.addEventListener("scroll", updateNav, { passive: true });
    return () => window.removeEventListener("scroll", updateNav);
  }, []);

  // Zoom halus foto hero: scale mengikuti posisi scroll (1 → 1.08 saat hero
  // hampir keluar layar), membesar saat scroll ke bawah dan mengecil saat
  // kembali ke atas. rAF-throttled, listener pasif, mati saat reduce-motion.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const img = document.querySelector<HTMLImageElement>(".hero-photo img");
    if (!img) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const progress = Math.min(
        Math.max(window.scrollY / (window.innerHeight * 0.9), 0),
        1,
      );
      img.style.transform = `scale(${(1 + progress * 0.08).toFixed(4)})`;
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
      img.style.transform = "";
    };
  }, []);

  // Ambient mode: warna latar mengikuti seksi yang sedang di layar,
  // berubah halus saat scroll (tanpa batas keras antar seksi).
  useEffect(() => {
    const sections = Array.from(
      document.querySelectorAll<HTMLElement>(".playground main > section"),
    );
    const targets = [
      document.querySelector<HTMLElement>(".ambient-bg"),
      document.querySelector<HTMLElement>(".play-nav"),
    ].filter((el): el is HTMLElement => el !== null);
    const menuEl = document.querySelector<HTMLElement>(".play-menu");
    if (targets.length === 0 || sections.length === 0) return;
    const colors: [number, number, number][][] = [
      [[27, 58, 47], [122, 74, 46]],
      [[156, 175, 136], [233, 217, 168]],
      [[197, 216, 45], [17, 35, 34]],
      [[176, 106, 44], [216, 162, 94]],
      [[143, 122, 86], [197, 216, 45]],
      [[192, 96, 58], [28, 20, 15]],
      [[191, 90, 52], [224, 201, 161]],
    ];
    const mix = (
      a: [number, number, number],
      b: [number, number, number],
      t: number,
    ) =>
      `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(" ")})`;
    let stops: { at: number; c: [number, number, number][] }[] = [];
    const measure = () => {
      stops = sections.map((el, i) => {
        const r = el.getBoundingClientRect();
        return {
          at: r.top + window.scrollY + r.height / 2,
          c: colors[Math.min(i, colors.length - 1)],
        };
      });
    };
    let lastC1 = "";
    let lastC2 = "";
    let frame = 0;
    const update = () => {
      frame = 0;
      if (stops.length === 0) measure();
      const mid = window.scrollY + window.innerHeight / 2;
      let idx = 0;
      while (idx < stops.length - 1 && mid > stops[idx + 1].at) idx += 1;
      const a = stops[idx];
      const b = stops[Math.min(idx + 1, stops.length - 1)];
      const t = Math.min(
        Math.max((mid - a.at) / Math.max(b.at - a.at, 1), 0),
        1,
      );
      const c1 = mix(a.c[0], b.c[0], t);
      const c2 = mix(a.c[1], b.c[1], t);
      if (c1 === lastC1 && c2 === lastC2) return;
      lastC1 = c1;
      lastC2 = c2;
      for (const el of targets) {
        el.style.setProperty("--amb-1", c1);
        el.style.setProperty("--amb-2", c2);
      }
      if (menuEl && menuEl.classList.contains("is-open")) {
        menuEl.style.setProperty("--amb-1", c1);
        menuEl.style.setProperty("--amb-2", c2);
      }
    };
    const syncMenu = () => {
      if (menuEl && lastC1 && lastC2) {
        menuEl.style.setProperty("--amb-1", lastC1);
        menuEl.style.setProperty("--amb-2", lastC2);
      }
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const onResize = () => {
      measure();
      onScroll();
    };
    measure();
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });
    window.addEventListener("load", onResize);
    window.addEventListener("play-ambient-sync", syncMenu);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("load", onResize);
      window.removeEventListener("play-ambient-sync", syncMenu);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  // Anchor internal: cukup scroll, jangan ubah hash di address bar.
  const scrollToSection = (event: MouseEvent<HTMLAnchorElement>) => {
    const href = event.currentTarget.getAttribute("href");
    if (!href?.startsWith("#")) return;
    const target = document.getElementById(href.slice(1));
    if (!target) return;
    event.preventDefault();
    window.dispatchEvent(new Event("play-scroll-sync"));
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const behavior = reduce ? "auto" : "smooth";
    if (href === "#visit") {
      window.scrollTo({ top: document.documentElement.scrollHeight, behavior });
      return;
    }
    target.scrollIntoView({ behavior });
  };

  return (
    <ViewTransition
      enter={{
        "nav-forward": "nav-forward",
        "nav-back": "nav-back",
        default: "nav-fade",
      }}
      exit={{
        "nav-forward": "nav-forward",
        "nav-back": "nav-back",
        default: "nav-fade",
      }}
      default="none"
    >
      <div className="playground" id="top">
      <header
        className={`play-nav ${navScrolled ? "play-nav-scrolled" : ""} ${
          mobileMenuOpen ? "play-nav-menu-open" : ""
        }`}
      >
        <a href="#top" className="play-logo" onClick={scrollToSection}>
          <Image
            src="/brand/logo-hijau.png"
            alt="Seasons Coffee Malang"
            width={1080}
            height={1080}
            priority
            className="play-logo-light"
          />
          <Image
            src="/brand/logo-white.png"
            alt=""
            width={1080}
            height={1080}
            priority
            className="play-logo-dark"
          />
        </a>
        <nav aria-label="Main navigation">
          <Link href="/feedback" transitionTypes={["nav-forward"]}>
            Drop your thoughts
          </Link>
          <Link href="/rsvp" transitionTypes={["nav-forward"]}>
            Reservation
          </Link>
        </nav>
        <div className="play-social">
          <a href={cafe.instagram} aria-label="Instagram Seasons Coffee Malang">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <rect x="3" y="3" width="18" height="18" rx="5" />
              <circle cx="12" cy="12" r="4" />
              <circle cx="17.2" cy="6.8" r="1.1" fill="currentColor" stroke="none" />
            </svg>
          </a>
          <a href="http://wa.me/6282330741950" aria-label="WhatsApp Seasons Coffee">
            <svg viewBox="-1 -1 26 26" fill="currentColor" aria-hidden="true">
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413z" />
            </svg>
          </a>
          <button
            type="button"
            className={`play-burger ${mobileMenuOpen ? "is-open" : ""}`}
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
          >
            <span className="play-burger-line" />
            <span className="play-burger-line" />
            <span className="play-burger-line" />
          </button>
        </div>
      </header>
      <div
        className={`play-menu ${mobileMenuOpen ? "is-open" : ""}`}
        aria-hidden={!mobileMenuOpen}
      >
        <nav aria-label="Mobile navigation">
          <Link
            href="/feedback"
            transitionTypes={["nav-forward"]}
            onClick={() => setMobileMenuOpen(false)}
          >
            Feedback
          </Link>
          <Link
            href="/rsvp"
            transitionTypes={["nav-forward"]}
            onClick={() => setMobileMenuOpen(false)}
          >
            Reservation
          </Link>
        </nav>
        <div className="play-menu-foot">
          <div>
            <p className="play-label">Visit</p>
            <p>Jl. Srikaya No. 5, Klojen, Malang</p>
            <p>Open daily 10.00 — 01.00 WIB</p>
          </div>
        </div>
      </div>
      <main>
        <div className="ambient-bg" aria-hidden="true" />
        <section className="play-hero">
          <div className="hero-media">
            <Image
              src={photos.hero}
              alt="Seasons Coffee Malang seen from the street, canopy stretched over the front terrace"
              fill
              priority
              sizes="100vw"
            />
          </div>
          <div className="hero-copy">
            <p className="play-label">Seasons Coffee · Malang</p>
            <h1>
              <span>Your daily</span>
              <em>good cup.</em>
            </h1>
            <p>
              Good drinks, a long table, and enough reason to stay for one more
              round.
            </p>
          </div>
          <aside className="hero-meta" aria-label="Informasi Seasons Coffee">
            <p className="play-label">Klojen · Malang</p>
            <p className="hero-venue">Jl. Srikaya No. 5</p>
            <div className="hero-rule">
              <span>Open daily</span>
              <span>10.00 — 01.00 WIB</span>
            </div>
          </aside>
          <nav className="hero-tabs" aria-label="Seksi halaman">
            {[
              ["#menu", "01", "Menu board"],
              ["#bar", "02", "From the counter"],
              ["#visit", "03", "Find us"],
            ].map(([href, num, label]) => (
              <a key={href} href={href} onClick={scrollToSection}>
                <span className="hero-tab-bar" aria-hidden="true" />
                <span className="hero-tab-num">{num}</span>
                <span className="hero-tab-label">{label}</span>
              </a>
            ))}
          </nav>
        </section>

        <section className="about-section">
          <Reveal>
            <p className="play-label">01 / A ROOM FOR YOUR USUAL</p>
            <p className="about-script">Welcome to Seasons</p>
            <div className="about-grid">
              <h2>
                Come for
                <br />
                <em>your cup.</em>
              </h2>
              <p className="about-lead">
                Seasons Coffee Malang is your pause between plans. Bring a
                friend, find a corner, make the table yours.
              </p>
              <p className="about-note">{cafe.tagline}</p>
            </div>
          </Reveal>
        </section>

        <section id="menu" className="menu-section">
          <Reveal className="section-head">
            <div>
              <p className="play-label">02 / MENU BOARD</p>
              <h2>
                What are you
                <br />
                <em>having?</em>
              </h2>
            </div>
            <p>Pick a lane. Every category gets its own counter mood.</p>
          </Reveal>
          <div className="menu-book">
            <div className="menu-cover">
              <p className="menu-cover-kicker">Your daily rituals,</p>
              <p className="menu-cover-title">Menu</p>
              <p className="menu-cover-meta">
                MADE FOR EVERY MOMENT.
              </p>
            </div>
            <div className="flipbook">
              <iframe
                className="heyzine-frame"
                src="https://heyzine.com/flip-book/b4196ce299.html"
                title="Seasons Coffee Menu Flipbook"
                allowFullScreen
                allow="autoplay; fullscreen; clipboard-write"
                scrolling="no"
                loading="lazy"
              />
            </div>
          </div>
          <p className="board-order play-reveal">
            Order online: <a href={cafe.grabfood}>GrabFood ↗</a>
            <a href="https://shopee.co.id/universal-link/now-food/shop/23283003?deep_and_deferred=1&shareChannel=whatsapp">ShopeeFood ↗</a>
          </p>
        </section>

        <section id="bar" className="brew-section">
          <div className="brew-image">
            <Image
              src={photos.process}
              alt="Coffee preparation at Seasons Coffee counter"
              fill
              sizes="(max-width: 800px) 100vw, 52vw"
            />
            <span>COUNTER / ALL DAY</span>
          </div>
          <Reveal className="brew-copy">
            <p className="play-label">03 / FROM COUNTER TO TABLE</p>
            <h2>
              Made in
              <br />
              <em>good time.</em>
            </h2>
            <p>
              Watch the counter, catch up with your people, and let your order
              arrive when it is ready.
            </p>
            <ol>
              {[
                "Choose your usual",
                "Meet it at the counter",
                "Settle in with your cup",
              ].map((step, index) => (
                <li className="brew-step" key={step}>
                  <span>0{index + 1}</span>
                  {step}
                </li>
              ))}
            </ol>
          </Reveal>
        </section>

        <section className="gallery-section">
          <Reveal className="section-head">
            <div>
              <p className="play-label">04 / AROUND SEASONS</p>
              <h2>
                Small moments.
                <br />
                <em>Big stays.</em>
              </h2>
            </div>
          </Reveal>
          <div className="gallery-grid">
            <figure className="gallery-shot shot-one">
              <Image
                src={photos.gallery}
                alt="Barista working behind the Seasons Coffee counter"
                fill
                sizes="(max-width: 700px) 92vw, 43vw"
              />
              <figcaption>01 / behind the bar</figcaption>
            </figure>
            <figure className="gallery-shot shot-two">
              <Image
                src={photos.detail}
                alt="Steam rising from the espresso machine wand at Seasons Coffee"
                fill
                sizes="(max-width: 700px) 55vw, 25vw"
              />
              <figcaption>02 / little ritual</figcaption>
            </figure>
            <figure className="gallery-shot shot-three">
              <Image
                src={photos.storefront}
                alt="Glass of espresso resting on a digital scale at the Seasons Coffee bar"
                fill
                sizes="(max-width: 700px) 46vw, 42vw"
              />
              <figcaption>03 / pure precision</figcaption>
            </figure>
            <figure className="gallery-shot shot-four">
              <Image
                src={photos.facade}
                alt="Tall cactus beside the Seasons Coffee window line Whatever The Seasons We Create A Reason"
                fill
                sizes="(max-width: 700px) 92vw, 60vw"
              />
              <figcaption>
                04 / whatever the
                <br className="shot-four-br" /> seasons
              </figcaption>
            </figure>
          </div>
        </section>

        <section className="night-section">
          <Image
            src={photos.night}
            alt="Seasons Coffee glowing after dark"
            fill
            sizes="100vw"
          />
          <Reveal className="night-copy">
            <p className="play-label">05 / AFTER DARK</p>
            <h2>
              Keep night
              <br />
              <em>on pour.</em>
            </h2>
          </Reveal>
        </section>

        <section className="reviews-section">
          <p className="play-label play-reveal">06 / FROM THE TABLE</p>
          <div className="reviews-grid">
            {reviews.map((review, index) => (
              <blockquote className="play-reveal" key={review.quote}>
                <span>0{index + 1}</span>
                <p>“{review.quote}”</p>
                <cite>{review.meta}</cite>
              </blockquote>
            ))}
          </div>
        </section>
      </main>

      <section id="visit" className="final-cta">
          <div className="final-cta-main">
            <p className="play-label">
              Whatever the reasons, it&apos;s better at seasons
            </p>
            <h2>
              See you at
              <br />
              <em>Seasons.</em>
            </h2>
            <div className="final-cta-socials">
              <a href={cafe.instagram} target="_blank" rel="noreferrer">
                Instagram
              </a>
              <a
                href="https://www.tiktok.com/@seasonsmalang"
                target="_blank"
                rel="noreferrer"
              >
                TikTok
              </a>
            </div>
          </div>
          <div className="final-cta-meta">
            <div>
              <p className="play-label">Hours</p>
              <p>
                DAY TO DAY
                <br />
                10.00 — 01.00 WIB
              </p>
            </div>
            <div>
              <p className="play-label">Find us</p>
              <p>
                {cafe.addressLines.map((line) => (
                  <span key={line}>
                    {line}
                    <br />
                  </span>
                ))}
              </p>
            </div>
          </div>
          <div className="final-cta-map">
            <iframe
              src={mapsEmbedUrl}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              title="Lokasi Seasons Coffee di Google Maps"
            />
          </div>
          <p className="final-cta-copyright">© Seasons Coffee Malang</p>
        </section>
      </div>
    </ViewTransition>
  );
}
