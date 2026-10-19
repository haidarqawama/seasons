"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { cafe, menuTabs, reviews, rupiah } from "@/lib/menu";

const photos = {
  hero: "/editorial/hero.jpg", interior: "/editorial/interior.jpg",
  process: "/editorial/process.jpg", gallery: "/editorial/gallery.jpg",
  night: "/editorial/night.jpg", detail: "/editorial/detail.jpg",
};
const mapsUrl = "https://maps.app.goo.gl/NydA4GdXxdSARwV28";

function Reveal({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`play-reveal ${className}`}>{children}</div>;
}

export default function Home() {
  const [activeTab, setActiveTab] = useState(0);
  const [navScrolled, setNavScrolled] = useState(false);
  const tab = menuTabs[activeTab];

  useEffect(() => {
    const items = document.querySelectorAll<HTMLElement>(".play-reveal, .board-row, .brew-step, .gallery-shot");
    const observer = new IntersectionObserver((entries) => entries.forEach((entry) => {
      if (entry.isIntersecting) (entry.target as HTMLElement).dataset.in = "true";
    }), { threshold: 0.14 });
    items.forEach((item) => observer.observe(item));
    return () => observer.disconnect();
  }, [activeTab]);

  useEffect(() => {
    const updateNav = () => setNavScrolled(window.scrollY > 24);
    updateNav();
    window.addEventListener("scroll", updateNav, { passive: true });
    return () => window.removeEventListener("scroll", updateNav);
  }, []);

  return <div className="playground" id="top">
    <header className={`play-nav ${navScrolled ? "play-nav-scrolled" : ""}`}><a href="#top" className="play-logo"><Image src="/brand/logo-black.png" alt="Seasons Coffee Malang" width={1080} height={1080} priority className="play-logo-light" /><Image src="/brand/logo-white.png" alt="" width={1080} height={1080} priority className="play-logo-dark" /></a><nav aria-label="Main navigation"><a href="#menu">Menu</a><a href="#bar">Counter</a><a href="#visit">Visit</a></nav><a className="nav-order" href={cafe.grabfood}>Order ahead <b>↗</b></a></header>
    <main>
      <section className="play-hero">
        <Reveal className="hero-copy"><p className="hero-brand">SEASONS <span>COFFEE · MALANG</span></p><p className="play-label">KLOJEN, MALANG</p><h1><span>Your daily</span><em>good cup.</em></h1><p>Good drinks, a long table, and enough reason to stay for one more round.</p><div className="hero-actions"><a className="play-button" href="#menu">View menu <span>↓</span></a><a className="play-button order-ahead" href={cafe.grabfood}>Order ahead <span>↗</span></a></div></Reveal>
        <Reveal className="hero-visual"><figure className="hero-photo"><Image src={photos.hero} alt="Latte art and pastry served at Seasons Coffee" fill priority sizes="(max-width: 700px) 92vw, 54vw" /><figcaption>01 / house pour</figcaption></figure><figure className="hero-inset"><Image src={photos.interior} alt="Interior seating area at Seasons Coffee" fill sizes="(max-width: 700px) 38vw, 19vw" /><figcaption>come in</figcaption></figure><span className="steam steam-a" aria-hidden="true" /><span className="steam steam-b" aria-hidden="true" /></Reveal>
      </section>
      <aside className="visit-strip" aria-label="Informasi Seasons Coffee"><span>KLOJEN · MALANG</span><i aria-hidden="true" /><span>OPEN DAILY · 10.00—01.00 WIB</span><p>Slow coffee, easy stays.</p></aside>

      <section className="about-section"><Reveal><p className="play-label">01 / A ROOM FOR YOUR USUAL</p><div className="about-grid"><h2>Come for<br /><em>your cup.</em></h2><p className="about-lead">Seasons Coffee Malang is your pause between plans. Bring a friend, find a corner, make the table yours.</p><p className="about-note">{cafe.tagline}</p></div></Reveal></section>

       <section id="menu" className="menu-section"><Reveal className="section-head"><div><p className="play-label">02 / MENU BOARD</p><h2>What are you<br /><em>having?</em></h2></div><p>Pick a lane. Every category gets its own counter mood.</p></Reveal><div className="menu-tabs" role="tablist" aria-label="Menu categories">{menuTabs.map((item, index) => <button key={item.id} role="tab" aria-selected={activeTab === index} className={`menu-tab accent-${index}`} onClick={() => setActiveTab(index)}>{item.label}</button>)}</div><div className={`menu-board accent-${activeTab}`} aria-live="polite"><div className="board-top"><span>SEASONS / {tab.label}</span></div>{tab.groups.map((group) => <div className="board-group" key={group.label}><h3>{group.label}</h3>{group.items.map((item, index) => <div className="board-row" key={item.name} style={{ "--delay": `${index * 55}ms` } as React.CSSProperties}><span>{String(index + 1).padStart(2, "0")}</span><strong>{item.name}{item.best && <sup>HOUSE PICK</sup>}</strong><i /><small>{item.note || ""}</small><b>{rupiah(item.price)}</b></div>)}</div>)}</div><a className="play-button board-button" href={cafe.grabfood}>Order this menu <span>↗</span></a></section>

      <section id="bar" className="brew-section"><div className="brew-image"><Image src={photos.process} alt="Coffee preparation at Seasons Coffee counter" fill sizes="(max-width: 800px) 100vw, 52vw" /><span>COUNTER / ALL DAY</span></div><Reveal className="brew-copy"><p className="play-label">03 / FROM COUNTER TO TABLE</p><h2>Made in<br /><em>good time.</em></h2><p>Watch the counter, catch up with your people, and let your order arrive when it is ready.</p><div className="brew-meter" aria-label="Brewing sequence"><div /><span>BREWING METER</span><b>100%</b></div><ol>{["Choose your usual", "Meet it at the counter", "Settle in with your cup"].map((step, index) => <li className="brew-step" key={step}><span>0{index + 1}</span>{step}</li>)}</ol></Reveal></section>

      <section className="gallery-section"><Reveal className="section-head"><div><p className="play-label">04 / AROUND SEASONS</p><h2>Small moments.<br /><em>Big stays.</em></h2></div></Reveal><div className="gallery-grid"><figure className="gallery-shot shot-one"><Image src={photos.gallery} alt="Coffee shop moment at Seasons Coffee" fill sizes="(max-width: 700px) 92vw, 43vw" /><figcaption>01 / the long table</figcaption></figure><figure className="gallery-shot shot-two"><Image src={photos.detail} alt="Coffee detail at Seasons Coffee" fill sizes="(max-width: 700px) 55vw, 25vw" /><figcaption>02 / little ritual</figcaption></figure><figure className="gallery-shot shot-three"><Image src={photos.interior} alt="A corner inside Seasons Coffee" fill sizes="(max-width: 700px) 55vw, 28vw" /><figcaption>03 / Klojen, Malang</figcaption></figure></div></section>

       <section className="night-section"><Image src={photos.night} alt="Seasons Coffee glowing after dark" fill sizes="100vw" /><div className="night-copy"><p className="play-label">05 / AFTER DARK</p><h2>Keep night<br /><em>on pour.</em></h2><a className="text-button light" href={mapsUrl}>Find the shop <span>↗</span></a></div><span className="last-call">LAST CALL<br />FOR GOOD CUPS</span></section>

      <section className="reviews-section"><Reveal><p className="play-label">06 / FROM THE TABLE</p><div className="reviews-grid">{reviews.map((review, index) => <blockquote key={review.quote}><span>0{index + 1}</span><p>“{review.quote}”</p><cite>{review.meta}</cite></blockquote>)}</div></Reveal></section>
      <section id="visit" className="visit-section"><Reveal><p className="play-label">07 / FIND US</p><div className="visit-grid"><h2>Meet at<br /><em>Seasons.</em></h2><div><p>{cafe.addressLines.map((line) => <span key={line}>{line}<br /></span>)}</p><p>{cafe.landmark}</p><a className="play-button" href={mapsUrl}>Open Google Maps <span>↗</span></a></div></div></Reveal></section>
      <section className="final-cta"><p className="play-label">{cafe.tagline}</p><h2>See you at<br /><em>the counter.</em></h2><a className="play-button cream" href={cafe.instagram}>Follow {cafe.instagramHandle} <span>↗</span></a></section>
    </main><footer className="play-footer"><span>© Seasons Coffee Malang</span><a href={cafe.instagram}>{cafe.instagramHandle}</a><span>Jl. Srikaya No. 5, Malang</span></footer>
  </div>;
}
