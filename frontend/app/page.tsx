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
    <header className="editorial-nav"><a href="#atas" className="brand">SEASONS<span>COFFEE MALANG</span></a><nav><a href="#menu">Menu</a><a href="#cerita">Cerita</a><a href="#lokasi">Datang</a></nav><a className="nav-order" href={cafe.grabfood}>Pesan ↗</a></header>
    <main>
      <section id="atas" className="editorial-hero"><div className="hero-copy"><p className="eyebrow">Klojen, Malang · 10.00—01.00</p><h1>Tempat kecil<br /><em>untuk jeda</em><br />yang besar.</h1><p className="hero-intro">Kopi, makanan, dan ruang yang mengikuti ritme harimu. Datang pagi, pulang malam—tetap terasa pas.</p><a className="text-link" href="#menu">Lihat menu ↓</a></div><figure className="hero-image"><Image src={photos.hero} alt="Iced latte Seasons Coffee" fill priority sizes="(max-width: 767px) 92vw, 62vw" /><figcaption>01 / iced latte, dibuat pelan-pelan</figcaption></figure></section>

      <section id="cerita" className="editorial-about reveal"><div className="section-kicker">01 — TENTANG</div><div className="about-grid"><h2>Ruang untuk<br /><em>bernapas.</em></h2><div><p className="lead">Seasons Coffee adalah coffee shop di tengah Klojen yang tidak buru-buru. Ada meja untuk bekerja, sudut untuk ngobrol, dan kopi yang dibuat sesuai musimnya.</p><p>Kami percaya alasan keluar rumah tidak harus rumit. Kadang cukup es kopi, udara sore, lalu satu jam tanpa agenda.</p></div><Image src={photos.interior} alt="Interior hangat Seasons Coffee" width={520} height={700} /></div></section>

      <section id="menu" className="editorial-menu reveal"><div className="section-kicker">02 — MENU / HARI INI</div><div className="menu-heading"><h2>Yang ingin<br /><em>kamu ulang.</em></h2><p>Harga langsung dari dapur kami. Pilih pelan, tidak ada yang mengejar.</p></div><div className="menu-list">{menuTabs[0].groups.map((group) => <div className="menu-group" key={group.label}><h3>{group.label}</h3>{group.items.map((item) => <div className="menu-row" key={item.name}><div><strong>{item.name}</strong>{item.note && <small>{item.note}</small>}</div><span>{rupiah(item.price)}</span></div>)}</div>)}</div><a className="button-link" href="#menu-lengkap">Lihat semua menu ↓</a></section>

      <section className="editorial-process reveal"><div className="process-photo"><Image src={photos.process} alt="Proses menyiapkan minuman di bar" fill sizes="(max-width: 767px) 100vw, 45vw" /></div><div className="process-copy"><div className="section-kicker">03 — PROSES</div><h2>Dibuat dengan<br /><em>tangan yang hadir.</em></h2><p>Setiap gelas melewati bar kami satu per satu. Biji, es, susu, dan waktu kami ukur supaya rasa tetap punya ruang.</p><span className="process-number">02 / 06</span></div></section>

      <section id="galeri" className="editorial-gallery reveal"><div className="section-kicker">04 — POTONGAN HARI</div><div className="gallery-grid"><Image src={photos.gallery} alt="Detail suasana Seasons Coffee" width={700} height={900} /><Image src={photos.detail} alt="Detail proses kopi" width={700} height={900} /><Image src={photos.night} alt="Seasons Coffee pada malam hari" width={700} height={900} /></div></section>

      <section className="editorial-night reveal"><Image src={photos.night} alt="Suasana Seasons Coffee di malam hari" fill sizes="100vw" /><div><p className="eyebrow">05 — MALAM</p><h2>Masih panjang<br /><em>malam ini.</em></h2><p>{cafe.hours}</p></div></section>

      <section className="editorial-reviews reveal"><div className="section-kicker">06 — KATA MEREKA</div><blockquote>“Tempatnya tenang, kopinya enak, dan rasanya selalu punya alasan untuk balik lagi.”</blockquote><p>— tamu Seasons, setelah hujan</p></section>
      <section id="lokasi" className="editorial-location reveal"><div><div className="section-kicker">07 — LOKASI</div><h2>Sampai<br /><em>ketemu di sini.</em></h2></div><div><p>{cafe.addressLines.map((line) => <span key={line}>{line}<br /></span>)}</p><p>{cafe.landmark}<br />{cafe.hours}</p><a className="button-link" href={cafe.maps}>Buka Google Maps ↗</a></div></section>
      <section className="editorial-cta"><p className="eyebrow">Whatever the seasons, we create a reason.</p><h2>Ambil jedamu<br /><em>di Seasons.</em></h2><a className="button-link button-light" href={cafe.instagram}>Ikuti cerita kami ↗</a></section>
    </main><footer className="editorial-footer"><span>© Seasons Coffee Malang</span><SuasanaSwitch /><span>Jl. Srikaya No. 5, Malang</span></footer>
  </div>;
}
