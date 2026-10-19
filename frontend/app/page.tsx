import About from "@/components/About";
import Cta from "@/components/Cta";
import DayArc from "@/components/DayArc";
import Footer from "@/components/Footer";
import FullMenu from "@/components/FullMenu";
import Gallery from "@/components/Gallery";
import Hero from "@/components/Hero";
import LampuDinyalakan from "@/components/LampuDinyalakan";
import Location from "@/components/Location";
import Malam from "@/components/Malam";
import MotionController from "@/components/MotionController";
import Navbar from "@/components/Navbar";
import Process from "@/components/Process";
import Reviews from "@/components/Reviews";
import Signature from "@/components/Signature";
import Statement from "@/components/Statement";

export default function Home() {
  return (
    <>
      <MotionController />
      {/* Lapisan atmosfer: tiga lapisan fixed yang digerakkan --progress.
          Halaman mati preloader sesuai spec (tidak ada preloader). */}
      <DayArc />
      <Navbar />
      <main className="relative z-10">
        <Hero />
        <Statement />
        <About />
        <LampuDinyalakan />
        <Signature />
        <Process />
        <FullMenu />
        <Gallery />
        <Malam />
        <Reviews />
        <Location />
        <Cta />
      </main>
      <Footer />
    </>
  );
}
