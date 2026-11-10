"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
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
    note: "Based americano dengan tambahan green apple yang membuat rasa lebih fruty, sweet dan segar",
    best: false,
  },
  Berrycano: {
    note: "Based americano dengan tambahan strawberry puree yang membuat rasa lebih fruty, sweet dan segar",
  },
  "Mont Blanc": {
    note: "Based americano dengan tambahan flavor orange dan cloud foam yang membuat rasa lebih asam, creamy dan rempah",
  },
  "Americano Classic": {
    note: "Kopi hitam dengan beans full arabica based non sugar dengan aroma dan rasa yang lebih fruty dan sweet",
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
    note: "Matcha yang dibuat cloud foam ditambah strawberry puree yang lebih fruty dan creamy",
  },
  "Earthy Matcha": {
    note: "Matcha puree dengan susu tambahan bunga telang yang memberi warna alami pada susu",
  },
  "Matcha Coconut": {
    note: "Matcha yang dibuat cloud dengan larutan kelapa yang lebih seger dan creamy",
  },
  // MOCKTAIL
  "Rona Muda": {
    note: "Mocktail milk based yang lebih creamy dan fruty, rasa nya lebih ke yoghurt berry",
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

// Microcopy penutup per kategori. Semua klaim diambil dari note di
// lib/menu.ts / MENU_OVERRIDES — tidak ada bahan baru yang dikarang.
const CATEGORY_NOTES: Record<string, string> = {
  kopi: "Base aren · double espresso · beans full arabica",
  "matcha-cokelat":
    "Matcha bunga telang · dark choco, crumble oreo & pistachio",
  mocktail: "Milk, juice & black tea based · creamy, rempah, floral",
  makanan:
    "Mix platter untuk sharing · pizza tipis renyah · pasta rich & creamy",
};

// Foto produk per item (frontend/public/menu-products/<slug>.jpg, 800×1200).
// Item yang tidak ada di peta ini tetap statis — barisnya tidak bisa diklik.
const PRODUCT_PHOTOS: Record<string, string> = {
  Gepecano: "/menu-products/gepecano.jpg",
  "Mont Blanc": "/menu-products/mont-blanc.jpg",
  "Americano Classic": "/menu-products/americano-classic.jpg",
  "Americano Coconut": "/menu-products/americano-coconut.jpg",
  "Ice Latte": "/menu-products/ice-latte.jpg",
  "Ice Cappuccino": "/menu-products/ice-cappuccino.jpg",
  "Kosu OG": "/menu-products/kosu-og.jpg",
  "Kosu Awan Keju": "/menu-products/kosu-awan-keju.jpg",
  "Kosu Plant Based": "/menu-products/kosu-plant-based.jpg",
  Chocolate: "/menu-products/chocolate.jpg",
  "Chocolate Hazelnut": "/menu-products/chocolate-hazelnut.jpg",
  "Chocolate Banana Mint": "/menu-products/chocolate-banana-mint.jpg",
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
  "Chicken Teriyaki": "/menu-products/chicken-teriyaki.jpg",
  "Beef Gyudon": "/menu-products/beef-gyudon.jpg",
  "Salted Egg Chicken Rice":
    "/menu-products/salted-egg-chicken-rice.jpg",
  "Nasi Goreng Jawa": "/menu-products/nasi-goreng-jawa.jpg",
  "Spaghetti Carbonara": "/menu-products/spaghetti-carbonara.jpg",
  Bolognese: "/menu-products/bolognese.jpg",
  "Aglio Olio": "/menu-products/aglio-olio.jpg",
};

// Chicken Teriyaki ada di BUKU MENU.pdf (idr 29k, MAIN MEALS) tapi tidak ada
// di lib/menu.ts — disisipkan di lapisan ini saja supaya lib/menu.ts tidak
// diubah. Posisi mengikuti urutan PDF: setelah Chicken Katsudon.
const menuTabsView = menuTabs.map((tabItem) => {
  if (tabItem.id !== "makanan") return tabItem;
  return {
    ...tabItem,
    groups: tabItem.groups.map((group) => {
      if (group.label !== "Main") return group;
      const items = [...group.items];
      const at = items.findIndex((i) => i.name === "Chicken Katsudon");
      items.splice(at + 1, 0, { name: "Chicken Teriyaki", price: 29000 });
      return { ...group, items };
    }),
  };
});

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
  const [productPhoto, setProductPhoto] = useState<{
    name: string;
    price: number;
    note: string;
    src: string;
  } | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const originRowRef = useRef<HTMLElement | null>(null);
  const tab = menuTabsView[activeTab];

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

  useEffect(() => {
    const updateNav = () => setNavScrolled(window.scrollY > 24);
    updateNav();
    window.addEventListener("scroll", updateNav, { passive: true });
    return () => window.removeEventListener("scroll", updateNav);
  }, []);

  // Lightbox: kunci scroll body, fokus ke tombol tutup, tutup dengan Escape.
  useEffect(() => {
    if (!productPhoto) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setProductPhoto(null);
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKey);
    };
  }, [productPhoto]);

  // Setelah modal tertutup, kembalikan fokus ke row yang tadi membukanya.
  useEffect(() => {
    if (productPhoto) return;
    const row = originRowRef.current;
    originRowRef.current = null;
    if (row?.isConnected) row.focus();
  }, [productPhoto]);

  return (
    <div className="playground" id="top">
      <header className={`play-nav ${navScrolled ? "play-nav-scrolled" : ""}`}>
        <a href="#top" className="play-logo">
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
          <a href="#menu">Menu</a>
          <a href="#bar">Counter</a>
          <a href="#visit">Visit</a>
        </nav>
        <a className="nav-order" href={cafe.grabfood}>
          Order ahead <b>↗</b>
        </a>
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
              <a className="play-button" href="#menu">
                View menu <span>↓</span>
              </a>
              <a className="play-button order-ahead" href={cafe.grabfood}>
                Order ahead <span>↗</span>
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
              <figcaption>01 / street view</figcaption>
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
                onClick={() => setActiveTab(index)}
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
                  const note = override?.note ?? item.note;
                  const best = override?.best ?? item.best;
                  const photoSrc = PRODUCT_PHOTOS[item.name];
                  const openPhoto = (el: HTMLElement) => {
                    originRowRef.current = el;
                    setProductPhoto({
                      name: item.name,
                      price: item.price,
                      note: note || "",
                      src: photoSrc,
                    });
                  };
                  return (
                    <div
                      className={`board-row${photoSrc ? " photo-row" : ""}`}
                      key={item.name}
                      style={
                        { "--delay": `${index * 55}ms` } as React.CSSProperties
                      }
                      role={photoSrc ? "button" : undefined}
                      tabIndex={photoSrc ? 0 : undefined}
                      aria-label={
                        photoSrc ? `Lihat foto ${item.name}` : undefined
                      }
                      onClick={
                        photoSrc
                          ? (e) => openPhoto(e.currentTarget)
                          : undefined
                      }
                      onKeyDown={
                        photoSrc
                          ? (e) => {
                              if (e.key === "Enter" || e.key === " ") {
                                e.preventDefault();
                                openPhoto(e.currentTarget);
                              }
                            }
                          : undefined
                      }
                    >
                      <span>{String(index + 1).padStart(2, "0")}</span>
                      <strong>
                        {item.name}
                        {best && <span className="pick">house pick</span>}
                        {photoSrc && (
                          <span className="row-go" aria-hidden="true">
                            ↗
                          </span>
                        )}
                      </strong>
                      <i />
                      <small>{note || ""}</small>
                      <b>{rupiah(item.price)}</b>
                    </div>
                  );
                })}
              </div>
            ))}
            <p className="board-note">{CATEGORY_NOTES[tab.id]}</p>
          </div>
          <p className="board-order">
            Order online: <a href={cafe.grabfood}>GrabFood ↗</a>
            <a href={cafe.instagram}>Instagram ↗</a>
            <a href={mapsUrl}>Google Maps ↗</a>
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
          <p className="play-label">{cafe.tagline}</p>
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
      {productPhoto && (
        <div className="lightbox" onClick={() => setProductPhoto(null)}>
          <div
            className="lightbox__panel"
            role="dialog"
            aria-modal="true"
            aria-label={productPhoto.name}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              ref={closeRef}
              type="button"
              className="lightbox__close"
              aria-label="Tutup foto"
              onClick={() => setProductPhoto(null)}
            >
              ✕
            </button>
            <figure className="lightbox__shot">
              <Image
                src={productPhoto.src}
                alt={productPhoto.name}
                width={800}
                height={1200}
              />
            </figure>
            <div className="lightbox__info">
              <p className="play-label">MENU / PHOTO</p>
              <h3>{productPhoto.name}</h3>
              <p className="lightbox__price">{rupiah(productPhoto.price)}</p>
              {productPhoto.note && (
                <p className="lightbox__note">{productPhoto.note}</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
