"use client";

import Image from "next/image";
import Link from "next/link";
import { ViewTransition, useEffect, useState, type MouseEvent } from "react";
import { cafe, menuTabs, reviews, rupiah } from "@/lib/menu";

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

type MenuOverride = { note?: string; best?: boolean };

// Deskripsi mengikuti assets/BUKU MENU.pdf (typo PDF sudah dirapikan).
// lib/menu.ts sengaja tidak diubah; map ini hanya menimpa note/best saat render.
// Item yang tidak ada di sini (Hot, Americano Coconut) tetap pakai isi menu.ts.
const MENU_OVERRIDES: Record<string, MenuOverride> = {
  // BLACK
  Gepecano: {
    note: "Based americano dengan tambahan green apple yang membuat rasa lebih fruity, sweet dan segar",
    best: false,
  },
  Berrycano: {
    note: "Based americano dengan tambahan strawberry puree yang membuat rasa lebih fruity, sweet dan segar",
  },
  "Mont Blanc": {
    note: "Based americano dengan tambahan flavor orange dan cloud foam yang membuat rasa lebih asam, creamy dan rempah",
  },
  "Americano Classic": {
    note: "Kopi hitam dengan beans full arabica based non sugar dengan aroma dan rasa yang lebih fruity dan sweet",
  },
  // WHITE
  "Ice Latte": { note: "Kopi double espresso ditambah susu based no sugar" },
  "Ice Cappuccino": {
    note: "Kopi double espresso ditambah susu based no sugar dan diberi topping coklat tiramisu",
  },
  "Dirty Latte": {
    note: "Kopi double espresso ditambah susu oat based no sugar dengan gelas yang dingin (Tanpa es batu)",
  },
  // CHOCOLATE
  Chocolate: {
    note: "Dark Choco vanilla diberi topping foam dan crumble oreo",
  },
  "Chocolate Hazelnut": {
    note: "Dark choco dengan aroma nutty dan diberi topping foam dan crumble pistachio",
  },
  "Chocolate Banana Mint": {
    note: "Dark Choco rasa pisang dengan sentuhan mint yang lebih segar ditambah foam dan crumble red velvet",
  },
  // SIGNATURE KOSU
  "Kosu OG": {
    note: "Es kopi susu originalnya seasons dengan based aren yang lebih creamy",
  },
  "Kosu Awan Keju": {
    note: "Es kopi susu aroma rempah dengan foam keju yang lebih creamy",
  },
  "Kosu Plant Based": {
    note: "Es kopi susu plant based menggunakan susu oat yang lebih creamy dan nutty",
  },
  "Earl Grey Milk Tea": {
    note: "perpaduan teh Earl Grey aromatik dengan susu creamy yang lembut, menghadirkan rasa floral citrus khas bergamot",
  },
  // MATCHA
  "Matcha Cloud Berry": {
    note: "Matcha yang dibuat cloud foam ditambah strawberry puree yang lebih fruity dan creamy",
  },
  "Earthy Matcha": {
    note: "Matcha puree dengan susu tambahan bunga telang yang memberi warna alami pada susu",
  },
  "Matcha Coconut": {
    note: "Matcha yang dibuat cloud dengan larutan kelapa yang lebih seger dan creamy",
  },
  // MOCKTAIL
  "Rona Muda": {
    note: "Mocktail milk based yang lebih creamy dan fruity, rasa nya lebih ke yoghurt berry",
  },
  "Jam 5 Sore": {
    note: "Mocktail based juice yang lebih seger dengan aroma rempah yang kuat",
  },
  "Usai Hujan": {
    note: "Mocktail based black tea yang dominan ke floral dengan tambahan cloud foam yang creamy",
  },
  "Mawar Gugur": {
    note: "Mocktail based teh rose yang lebih dominan ke asam dan aroma floral",
  },
  // SNACKS
  "French Fries Cheese": {
    note: "kentang goreng renyah disajikan dengan saus keju creamy.",
  },
  "Mushroom Crispy": {
    note: "Jamur goreng tepung yang renyah di luar dan juicy di dalam.",
  },
  "Onion Ring": {
    note: "Bawang Bombai renyah disajikan dengan saus keju pedas & manis.",
  },
  "Mix Platter": {
    note: "kombinasi kentang goreng, onion ring, sosis, dan chicken nugget. cocok buat sharing.",
  },
  "Tahu Cabe Garam": {
    note: "Tahu goreng renyah dengan taburan cabe bawang putih, dan bumbu garam gurih yang harum.",
  },
  "Cookies n Cream Lava Toast": {
    note: "toast hangat dengan isian cream lumer dan remahan oreo.",
  },
  // PIZZA
  Cheesy: {
    note: "pizza bolognese dengan keju melimpah dan isian sosis yang savory.",
  },
  "Beef Supreme": {
    note: "pizza dengan saus bolognese kaya rasa, daging melimpah, dan keju yang gurih.",
    best: true,
  },
  "Corn & Mushroom": {
    note: "perpaduan rasa segar dan creamy dengan sentuhan sayur dan keju yang ringan.",
  },
  // MAIN
  "Chicken Pop Sambal Matah": {
    note: "chicken pop renyah dipadu sambal matah segar dengan aroma serai dan bawang.",
    best: true,
  },
  "Chicken Katsudon": {
    note: "chicken katsu lembut dengan telur dan saus khas jepang, disajikan di atas nasi hangat.",
    best: true,
  },
  "Chicken Teriyaki": {
    note: "chicken katsu lembut dengan telur dan saus khas jepang, disajikan di atas nasi hangat.",
  },
  "Beef Gyudon": {
    note: "irisan daging sapi empuk dimasak saus manis gurih ala jepang, disajikan di atas nasi.",
  },
  "Japanese Katsu Curry": {
    note: "chicken katsu crispy dengan saus kari jepang yang kental dan mild, lengkap dengan nasi.",
  },
  "Salted Egg Chicken Rice": {
    note: "ayam crispy dengan saus telur asin creamy yang gurih, disajikan hangat bersama nasi putih.",
  },
  "Nasi Goreng Jawa": {
    note: "nasi goreng tradisional dengan bumbu jawa khas harum dan penuh rasa.",
  },
  "Mie Goreng Jawa": {
    note: "mie goreng jawa dengan bumbu manis gurih, sayur, dan aroma smokey yang khas.",
  },
  // PASTA
  "Spaghetti Carbonara": {
    note: "spaghetti creamy dengan saus keju dan susu yang lembut, gurih dan comforting.",
  },
  Bolognese: {
    note: "saus daging tomat yang rich dan savory berpadu dengan spaghetti al dente.",
  },
  "Aglio Olio": {
    note: "spaghetti dengan olive oil, bawang putih dan cabai, simple dengan rasa yang bold.",
  },
};

// Foto produk per item (frontend/public/menu-products/<slug>.jpg, 800×1200).
// Item yang tidak ada di peta ini tetap statis — barisnya tidak bisa diklik.
const PRODUCT_PHOTOS: Record<string, string> = {
  Gepecano: "/menu-products/gepecano.jpg",
  Berrycano: "/menu-products/berrycano.jpg",
  "Mont Blanc": "/menu-products/mont-blanc.jpg",
  "Americano Classic": "/menu-products/americano-classic.jpg",
  "Americano Coconut": "/menu-products/americano-coconut.jpg",
  "Ice Latte": "/menu-products/ice-latte.jpg",
  "Ice Cappuccino": "/menu-products/ice-cappuccino.jpg",
  "Dirty Latte": "/menu-products/dirty-latte.jpg",
  Chocolate: "/menu-products/chocolate.jpg",
  "Chocolate Hazelnut": "/menu-products/chocolate-hazelnut.jpg",
  "Chocolate Banana Mint": "/menu-products/chocolate-banana-mint.jpg",
  "Kosu OG": "/menu-products/kosu-og.jpg",
  "Kosu Awan Keju": "/menu-products/kosu-awan-keju.jpg",
  "Kosu Plant Based": "/menu-products/kosu-plant-based.jpg",
  "Earl Grey Milk Tea": "/menu-products/earl-grey-milk-tea.jpg",
  "Matcha Cloud Berry": "/menu-products/matcha-cloud-berry.jpg",
  "Earthy Matcha": "/menu-products/earthy-matcha.jpg",
  "Matcha Coconut": "/menu-products/matcha-coconut.jpg",
  "Hot Americano": "/menu-products/hot-americano.jpg",
  "Hot Magic": "/menu-products/hot-magic.jpg",
  "Hot Cappuccino": "/menu-products/hot-cappuccino.jpg",
  "Earthy Hot Matcha": "/menu-products/earthy-hot-matcha.jpg",
  "Rona Muda": "/menu-products/rona-muda.jpg",
  "Jam 5 Sore": "/menu-products/jam-5-sore.jpg",
  "Usai Hujan": "/menu-products/usai-hujan.jpg",
  "Mawar Gugur": "/menu-products/mawar-gugur.jpg",
  "French Fries Cheese": "/menu-products/french-fries-cheese.jpg",
  "Mushroom Crispy": "/menu-products/mushroom-crispy.jpg",
  "Onion Ring": "/menu-products/onion-ring.jpg",
  "Mix Platter": "/menu-products/mix-platter.jpg",
  "Tahu Cabe Garam": "/menu-products/tahu-cabe-garam.jpg",
  "Cookies n Cream Lava Toast":
    "/menu-products/cookies-n-cream-lava-toast.jpg",
  Cheesy: "/menu-products/cheesy.jpg",
  "Beef Supreme": "/menu-products/beef-supreme.jpg",
  "Corn & Mushroom": "/menu-products/corn-mushroom.jpg",
  "Chicken Pop Sambal Matah":
    "/menu-products/chicken-pop-sambal-matah.jpg",
  "Chicken Katsudon": "/menu-products/chicken-katsudon.jpg",
  "Japanese Katsu Curry": "/menu-products/japanese-katsu-curry.jpg",
  "Chicken Teriyaki": "/menu-products/chicken-teriyaki.jpg",
  "Beef Gyudon": "/menu-products/beef-gyudon.jpg",
  "Salted Egg Chicken Rice":
    "/menu-products/salted-egg-chicken-rice.jpg",
  "Nasi Goreng Jawa": "/menu-products/nasi-goreng-jawa.jpg",
  "Mie Goreng Jawa": "/menu-products/mie-goreng-jawa.jpg",
  "Spaghetti Carbonara": "/menu-products/spaghetti-carbonara.jpg",
  Bolognese: "/menu-products/bolognese.jpg",
  "Aglio Olio": "/menu-products/aglio-olio.jpg",
};
// Chicken Teriyaki ada di BUKU MENU.pdf (idr 29k, MAIN MEALS) tapi tidak ada
// di lib/menu.ts — disisipkan di lapisan ini saja supaya lib/menu.ts tidak
// diubah. Posisi mengikuti urutan PDF: setelah Chicken Katsudon.
const menuTabsView = menuTabs.map((tabItem) => ({
  ...tabItem,
  groups: tabItem.groups.map((group) => {
    // Hot Chocolate disembunyikan dari landing (permintaan user);
    // lib/menu.ts tidak diubah — filtering di lapisan ini saja.
    let items = group.items.filter((item) => item.name !== "Hot Chocolate");
    if (tabItem.id === "makanan" && group.label === "Main") {
      const at = items.findIndex((i) => i.name === "Chicken Katsudon");
      items.splice(at + 1, 0, { name: "Chicken Teriyaki", price: 29000 });
    }
    return { ...group, items };
  }),
}));

// Item pertama pada tab yang punya foto; kalau tab tidak punya foto sama
// sekali, pakai item pertama sebagai pilihan awal panel foto.
function firstPhotoItem(tabItem: (typeof menuTabsView)[number]): string {
  const items = tabItem.groups.flatMap((group) => group.items);
  return (items.find((item) => PRODUCT_PHOTOS[item.name]) ?? items[0]).name;
}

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
  const [activeTab, setActiveTab] = useState(0);
  const [navScrolled, setNavScrolled] = useState(false);
  const [selectedName, setSelectedName] = useState(() =>
    firstPhotoItem(menuTabsView[0]),
  );
  const tab = menuTabsView[activeTab];
  const tabItems = tab.groups.flatMap((group) => group.items);
  const selectedItem =
    tabItems.find((item) => item.name === selectedName) ?? tabItems[0];
  const selectedPhoto = PRODUCT_PHOTOS[selectedItem.name];
  const selectedNote =
    MENU_OVERRIDES[selectedItem.name]?.note ?? selectedItem.note ?? "";

  useEffect(() => {
    const items = document.querySelectorAll<HTMLElement>(
      ".play-reveal, .board-row, .brew-step, .gallery-shot",
    );
    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          if (entry.isIntersecting)
            (entry.target as HTMLElement).dataset.in = "true";
        }),
      { threshold: 0.14 },
    );
    items.forEach((item) => observer.observe(item));
    return () => observer.disconnect();
  }, [activeTab]);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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

  // Anchor internal: cukup scroll, jangan ubah hash di address bar.
  const scrollToSection = (event: MouseEvent<HTMLAnchorElement>) => {
    const href = event.currentTarget.getAttribute("href");
    if (!href?.startsWith("#")) return;
    const target = document.getElementById(href.slice(1));
    if (!target) return;
    event.preventDefault();
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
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
      <header className={`play-nav ${navScrolled ? "play-nav-scrolled" : ""}`}>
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
            {mobileMenuOpen ? (
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            )}
          </button>
        </div>
        {mobileMenuOpen && (
          <div className="play-mobile-dropdown">
            <Link
              href="/feedback"
              transitionTypes={["nav-forward"]}
              onClick={() => setMobileMenuOpen(false)}
            >
              Drop your thoughts
            </Link>
            <Link
              href="/rsvp"
              transitionTypes={["nav-forward"]}
              onClick={() => setMobileMenuOpen(false)}
            >
              Reservation
            </Link>
          </div>
        )}
      </header>
      <main>
        <section className="play-hero">
          <Reveal className="hero-copy">
            <h1>
              <span>Your daily</span>
              <em>good cup.</em>
            </h1>
            <p>
              Good drinks, a long table, and enough reason to stay for one more
              round.
            </p>
            <div className="hero-actions">
              <a className="play-button" href="#menu" onClick={scrollToSection}>
                View menu <span>↓</span>
              </a>
            </div>
          </Reveal>
          <Reveal className="hero-visual">
            <figure className="hero-photo">
              <Image
                src={photos.hero}
                alt="Seasons Coffee Malang seen from the street, canopy stretched over the front terrace"
                fill
                priority
                sizes="(max-width: 700px) 90vw, 52vw"
              />
            </figure>
          </Reveal>
        </section>
        <aside className="visit-strip" aria-label="Informasi Seasons Coffee">
          <span>OPEN DAILY</span>
          <i aria-hidden="true" />
          <span>10.00—01.00 WIB</span>
          <p>Slow coffee, easy stays.</p>
        </aside>

        <section className="about-section">
          <Reveal>
            <p className="play-label">01 / A ROOM FOR YOUR USUAL</p>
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
          <div className="menu-stage">
            <figure className="menu-photo-panel">
              <div
                className={`menu-photo${selectedPhoto ? "" : " menu-photo--empty"}`}
              >
                {selectedPhoto ? (
                  <Image
                    key={selectedName}
                    src={selectedPhoto}
                    alt={selectedItem.name}
                    fill
                    sizes="(max-width: 767px) 100vw, 46vw"
                    className="menu-photo-img"
                  />
                ) : (
                  <span className="menu-photo-empty">photo coming soon</span>
                )}
              </div>
              <figcaption className="menu-strip">
                <span className="menu-strip-name">{selectedItem.name}</span>
                <span className="menu-strip-note">{selectedNote}</span>
              </figcaption>
            </figure>
            <div className="menu-stage-list">
              <div
                className="menu-tabs"
                role="tablist"
                aria-label="Menu categories"
              >
                {menuTabsView.map((item, index) => (
                  <button
                    key={item.id}
                    role="tab"
                    aria-selected={activeTab === index}
                    className={`menu-tab accent-${index}`}
                    onClick={() => {
                      setActiveTab(index);
                      setSelectedName(firstPhotoItem(menuTabsView[index]));
                      document
                        .querySelector(".menu-board")
                        ?.scrollTo({ top: 0 });
                    }}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <div
                className={`menu-board accent-${activeTab} menu-board--tall`}
                role="region"
                aria-label={`Menu ${tab.label}`}
                tabIndex={0}
                aria-live="polite"
              >
                <div className="board-top">
                  <span>SEASONS / {tab.label}</span>
                </div>
                {tab.groups.map((group) => (
                  <div className="board-group" key={group.label}>
                    <h3>{group.label}</h3>
                    {group.items.map((item, index) => {
                      const override = MENU_OVERRIDES[item.name];
                      const best = override?.best ?? item.best;
                      return (
                        <button
                          type="button"
                          className="board-row"
                          key={item.name}
                          aria-pressed={item.name === selectedItem.name}
                          style={
                            {
                              "--delay": `${index * 55}ms`,
                            } as React.CSSProperties
                          }
                          onClick={() => setSelectedName(item.name)}
                        >
                          <strong>
                            {item.name}
                            {best && <span className="pick">house pick</span>}
                          </strong>
                          <i />
                          <b>{rupiah(item.price)}</b>
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>
          <p className="board-order">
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
            <div className="brew-meter" aria-label="Brewing sequence">
              <div />
              <span>BREWING METER</span>
              <b>100%</b>
            </div>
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
                alt="Espresso pouring into a glass at Seasons Coffee"
                fill
                sizes="(max-width: 700px) 55vw, 25vw"
              />
              <figcaption>02 / little ritual</figcaption>
            </figure>
            <figure className="gallery-shot shot-three">
              <Image
                src={photos.facade}
                alt="Seasons Coffee facade with chairs, plants, and the window line Whatever The Seasons We Create A Reason"
                fill
                sizes="(max-width: 700px) 46vw, 28vw"
              />
              <figcaption>03 / whatever the seasons</figcaption>
            </figure>
            <figure className="gallery-shot shot-four">
              <Image
                src={photos.storefront}
                alt="Visitors seated at a table inside Seasons Coffee Malang, seen through the front window glass"
                fill
                sizes="(max-width: 700px) 92vw, 90vw"
              />
              <figcaption>04 / through the window</figcaption>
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
          <div className="night-copy">
            <p className="play-label">05 / AFTER DARK</p>
            <h2>
              Keep night
              <br />
              <em>on pour.</em>
            </h2>
            <a className="text-button light" href={mapsUrl}>
              Find the shop <span>↗</span>
            </a>
          </div>
          <span className="last-call">
            LAST CALL
            <br />
            FOR GOOD CUPS
          </span>
        </section>

        <section className="reviews-section">
          <Reveal>
            <p className="play-label">06 / FROM THE TABLE</p>
            <div className="reviews-grid">
              {reviews.map((review, index) => (
                <blockquote key={review.quote}>
                  <span>0{index + 1}</span>
                  <p>“{review.quote}”</p>
                  <cite>{review.meta}</cite>
                </blockquote>
              ))}
            </div>
          </Reveal>
        </section>
        <section id="visit" className="visit-section">
          <Reveal>
            <div className="visit-grid">
              <div className="visit-info">
                <p className="play-label">07 / FIND US</p>
                <h2>
                  Meet at
                  <br />
                  <em>Seasons.</em>
                </h2>
              </div>
              <div className="visit-address">
                <p>
                  {cafe.addressLines.map((line, i, arr) => (
                    <span key={line}>
                      {line}
                      {i < arr.length - 1 ? <br /> : null}
                    </span>
                  ))}
                </p>
              </div>
              <div className="visit-map">
                <iframe
                  src={mapsEmbedUrl}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  title="Lokasi Seasons Coffee di Google Maps"
                />
              </div>
            </div>
          </Reveal>
        </section>
        <section className="final-cta">
          <p className="play-label">Whatever the reasons, it's better at seasons</p>
          <h2>
            See you at
            <br />
            <em>the counter.</em>
          </h2>
          <a className="play-button cream" href={cafe.instagram}>
            Follow {cafe.instagramHandle} <span>↗</span>
          </a>
        </section>
      </main>
      <footer className="play-footer">
        <span>© Seasons Coffee Malang</span>
        <a href={cafe.instagram}>{cafe.instagramHandle}</a>
        <span>Jl. Srikaya No. 5, Malang</span>
      </footer>
      </div>
    </ViewTransition>
  );
}
