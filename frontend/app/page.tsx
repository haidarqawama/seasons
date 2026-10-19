"use client";

import Image from "next/image";
import { cafe, menuTabs, rupiah } from "@/lib/menu";
import Footer from "@/components/Footer";
import SuasanaSwitch from "@/components/SuasanaSwitch";

const photos = {
  hero: "/editorial/hero.jpg",
  interior: "/editorial/interior.jpg",
  process: "/editorial/process.jpg",
  gallery: "/editorial/gallery.jpg",
  night: "/editorial/night.jpg",
  detail: "/editorial/detail.jpg",
};

export default function Home() {
  return <div className="editorial-page">
    <div className="scroll-progress" aria-hidden="true" />
    <header className="editorial-nav"><a href="#top" className="brand">SEASONS<span>COFFEE MALANG</span></a><nav><a href="#menu">Menu</a><a href="#story">Story</a><a href="#location">Find us</a></nav><a className="nav-order sticker-link" href={cafe.grabfood}>Order ↗</a></header>
    <main>
      <section id="top" className="editorial-hero"><div className="hero-copy"><p className="eyebrow">Klojen, Malang · 10.00—01.00 WIB</p><h1><span>Make room</span><br /><em>for good</em><br /><span>things.</span></h1><p className="hero-intro">Coffee, food, and a little space to let the day land. Come early, stay late, make it yours.</p><a className="text-link" href="#menu">See the menu ↓</a></div><figure className="hero-image"><Image src={photos.hero} alt="Iced latte at Seasons Coffee" fill priority sizes="(max-width: 767px) 92vw, 62vw" /><b className="sticker sticker-lime">stay a while</b><figcaption>01 / iced latte, made slowly</figcaption></figure></section>

      <div className="marquee" aria-hidden="true"><span>GOOD COFFEE • GOOD COMPANY • MALANG NIGHTS • </span><span>GOOD COFFEE • GOOD COMPANY • MALANG NIGHTS • </span></div>
      <section id="story" className="editorial-about reveal"><div className="section-kicker">01 — THE STORY</div><div className="about-grid"><h2>A small place<br /><em>with big pause.</em></h2><div><p className="lead">Seasons Coffee sits in the middle of Klojen, Malang. A table for work, a corner for conversation, and coffee that follows its own rhythm.</p><p>No complicated reason needed. Sometimes it is iced coffee, late-afternoon air, and one hour with nowhere else to be.</p></div><Image src={photos.interior} alt="Warm interior of Seasons Coffee" width={520} height={700} /></div></section>

      <section id="menu" className="editorial-menu reveal"><div className="section-kicker">02 — ON THE TABLE</div><div className="menu-heading"><h2>Order your<br /><em>usual.</em></h2><p>Prices straight from our menu. Take your time. Nothing is chasing you.</p></div><div className="menu-list">{menuTabs[0].groups.map((group) => <div className="menu-group" key={group.label}><h3>{group.label}</h3>{group.items.map((item) => <div className="menu-row" key={item.name}><div><strong>{item.name}</strong>{item.note && <small>{item.note}</small>}</div><span>{rupiah(item.price)}</span></div>)}</div>)}</div><a className="button-link" href={cafe.grabfood}>See full menu ↗</a></section>

      <section className="editorial-process reveal"><div className="process-photo"><Image src={photos.process} alt="A drink being prepared at the bar" fill sizes="(max-width: 767px) 100vw, 45vw" /></div><div className="process-copy"><div className="section-kicker">03 — THE PROCESS</div><h2>Made by<br /><em>present hands.</em></h2><p>Every glass moves through our bar one at a time. Beans, ice, milk, and time get measured so flavour has room to breathe.</p><span className="process-number">02 / 06</span></div></section>

      <section id="gallery" className="editorial-gallery reveal"><div className="section-kicker">04 — LITTLE MOMENTS</div><div className="gallery-grid"><Image src={photos.gallery} alt="A detail of Seasons Coffee atmosphere" width={700} height={900} /><Image src={photos.detail} alt="A detail of coffee preparation" width={700} height={900} /><Image src={photos.night} alt="Seasons Coffee at night" width={700} height={900} /></div></section>

      <section className="editorial-night reveal"><Image src={photos.night} alt="Seasons Coffee at night" fill sizes="100vw" /><div><p className="eyebrow">05 — AFTER DARK</p><h2>The night is<br /><em>still young.</em></h2><p>Every day, 10.00 AM — 01.00 AM WIB</p></div></section>

      <section className="editorial-reviews reveal"><div className="section-kicker">06 — THEY SAID</div><blockquote>“Good coffee, easy atmosphere, and always a reason to come back.”</blockquote><p>— a Seasons guest, after the rain</p></section>
      <section id="location" className="editorial-location reveal"><div><div className="section-kicker">07 — FIND US</div><h2>See you<br /><em>around here.</em></h2></div><div><p>{cafe.addressLines.map((line) => <span key={line}>{line}<br /></span>)}</p><p>{cafe.landmark}<br />{cafe.hours}</p><a className="button-link" href={cafe.maps}>Open Google Maps ↗</a></div></section>
      <section className="editorial-cta"><p className="eyebrow">Whatever the seasons, we create a reason.</p><h2>Take your pause<br /><em>at Seasons.</em></h2><a className="button-link button-light" href={cafe.instagram}>Follow along ↗</a></section>
    </main><footer className="editorial-footer"><span>© Seasons Coffee Malang</span><SuasanaSwitch /><span>Jl. Srikaya No. 5, Malang</span></footer>
  </div>;
}
