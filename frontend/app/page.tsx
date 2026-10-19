"use client";

import Image from "next/image";
import { cafe, menuTabs, rupiah } from "@/lib/menu";
import SuasanaSwitch from "@/components/SuasanaSwitch";

const photos = {
  hero: "/editorial/hero.jpg", interior: "/editorial/interior.jpg",
  process: "/editorial/process.jpg", gallery: "/editorial/gallery.jpg",
  night: "/editorial/night.jpg", detail: "/editorial/detail.jpg",
};

export default function Home() {
  const drinks = menuTabs[0].groups.flatMap((group) => group.items).slice(0, 6);
  return <div className="coffee-page" id="top">
    <div className="coffee-progress" aria-hidden="true" />
    <header className="coffee-nav"><a href="#top" className="coffee-logo">SEASONS<span>COFFEE / MALANG</span></a><nav><a href="#menu">Menu</a><a href="#bar">Our bar</a><a href="#visit">Visit</a></nav><a className="coffee-order" href={cafe.grabfood}>Order coffee <b>↗</b></a></header>
    <main>
      <section className="coffee-hero">
        <div className="hero-copy coffee-reveal"><p className="coffee-label">Klojen, Malang · open daily</p><h1>Your daily<br /><i>good cup.</i></h1><p className="hero-blurb">Iced lattes, warm tables, and a bar that keeps moving. Come in for the coffee. Stay for the long middle of your day.</p><div className="hero-actions"><a className="coffee-button" href="#menu">View the menu <span>↓</span></a><a className="plain-link" href={cafe.grabfood}>Order ahead ↗</a></div></div>
        <div className="hero-stage coffee-reveal"><div className="hero-beans">freshly brewed<br />since morning</div><figure className="hero-shot"><Image src={photos.hero} alt="Iced latte at Seasons Coffee" fill priority sizes="(max-width: 700px) 88vw, 48vw" /><figcaption>01 / iced latte</figcaption></figure><figure className="hero-inset"><Image src={photos.interior} alt="Seasons Coffee interior and bar" fill sizes="220px" /><span>come on in</span></figure><span className="steam steam-one" /><span className="steam steam-two" /></div>
      </section>
      <div className="coffee-ticker" aria-hidden="true"><span>POUR · SIP · STAY · REPEAT &nbsp; / &nbsp; MALANG COFFEE HOURS &nbsp; / &nbsp; </span><span>POUR · SIP · STAY · REPEAT &nbsp; / &nbsp; MALANG COFFEE HOURS &nbsp; / &nbsp; </span></div>
      <section className="coffee-intro coffee-reveal"><div className="coffee-label">A room for your usual</div><div className="intro-grid"><h2>Good coffee<br /><i>feels like home.</i></h2><div><p className="intro-lead">Seasons is a coffee shop in Klojen for first sips, second meetings, and one more drink before heading home.</p><p>Find a sunny seat, watch the bar work, or bring your whole night along.</p></div><div className="table-note"><strong>TABLE 04</strong><span>your seat is ready</span><span className="live-light" /> open until 01:00</div></div></section>
      <section id="menu" className="coffee-menu coffee-reveal"><div className="menu-top"><div><div className="coffee-label">02 / The counter</div><h2>Pick your<br /><i>usual.</i></h2></div><p>Simple drinks, proper ingredients, made one order at a time.</p></div><div className="menu-board"><div className="board-head"><span>SEASONS / TODAY</span><span>10:00—01:00 WIB</span></div>{drinks.map((item, index) => <div className="board-row" key={item.name}><span className="board-number">0{index + 1}</span><strong>{item.name}</strong><span className="leader" /><small>{item.note || "made to order"}</small><b>{rupiah(item.price)}</b></div>)}</div><a className="coffee-button dark" href={cafe.grabfood}>See full menu <span>↗</span></a></section>
      <section id="bar" className="bar-section coffee-reveal"><div className="bar-photo"><Image src={photos.process} alt="Barista preparing coffee" fill sizes="(max-width: 700px) 100vw, 56vw" /><span className="photo-tag">bar / 02:14 pm</span></div><div className="bar-copy"><div className="coffee-label">03 / Behind the bar</div><h2>Made while<br /><i>you wait.</i></h2><p>Beans, ice, milk, and time. Our baristas keep every step visible, from the first grind to the last clean pour.</p><div className="brew-meter"><span>BREWING TODAY</span><i><b /></i><span>06 / 06</span></div></div></section>
      <section className="coffee-details coffee-reveal"><div className="detail-card"><Image src={photos.detail} alt="Coffee detail on the table" fill sizes="(max-width: 700px) 80vw, 30vw" /><span>little details matter</span></div><div className="gallery-card"><Image src={photos.gallery} alt="Seasons Coffee atmosphere" fill sizes="(max-width: 700px) 80vw, 38vw" /><span>good company, always</span></div><div className="detail-copy"><div className="coffee-label">04 / Around the table</div><h2>Stay for<br /><i>another round.</i></h2><p>There is always room for a slow afternoon, a loud table, or a quiet corner with your headphones on.</p></div></section>
      <section className="night-section coffee-reveal"><Image src={photos.night} alt="Seasons Coffee at night" fill sizes="100vw" /><div className="night-copy"><div className="coffee-label">05 / After dark</div><h2>Keep the night<br /><i>pouring.</i></h2><p>10.00 AM — 01.00 AM WIB</p><a href={cafe.maps}>Find the shop ↗</a></div><span className="night-sticker">last call<br />for coffee</span></section>
      <section id="visit" className="visit-section coffee-reveal"><div><div className="coffee-label">06 / Find us</div><h2>Meet at<br /><i>Seasons.</i></h2></div><div className="visit-info"><p>{cafe.addressLines.map((line) => <span key={line}>{line}<br /></span>)}</p><p>{cafe.landmark}<br />{cafe.hours}</p><a className="coffee-button" href={cafe.maps}>Open Google Maps <span>↗</span></a></div></section>
      <section className="coffee-cta"><div className="coffee-label">Whatever the season, make room for a good one.</div><h2>See you at<br /><i>the bar.</i></h2><a className="coffee-button light" href={cafe.instagram}>Follow along ↗</a></section>
    </main><footer className="coffee-footer"><span>© Seasons Coffee Malang</span><SuasanaSwitch /><span>Jl. Srikaya No. 5, Malang</span></footer>
  </div>;
}
