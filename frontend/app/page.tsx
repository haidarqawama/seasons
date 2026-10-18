import About from "@/components/About";
import Cta from "@/components/Cta";
import Footer from "@/components/Footer";
import FullMenu from "@/components/FullMenu";
import Gallery from "@/components/Gallery";
import Hero from "@/components/Hero";
import Location from "@/components/Location";
import MotionController from "@/components/MotionController";
import Navbar from "@/components/Navbar";
import Preloader from "@/components/Preloader";
import Process from "@/components/Process";
import Reviews from "@/components/Reviews";
import Signature from "@/components/Signature";
import Statement from "@/components/Statement";

export default function Home() {
  return (
    <>
      <MotionController />
      <Preloader />
      <Navbar />
      <main>
        <Hero />
        <Statement />
        <About />
        <Signature />
        <Process />
        <FullMenu />
        <Gallery />
        <Reviews />
        <Location />
        <Cta />
      </main>
      <Footer />
    </>
  );
}
