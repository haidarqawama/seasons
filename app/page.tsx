import About from "@/components/About";
import Footer from "@/components/Footer";
import FullMenu from "@/components/FullMenu";
import Gallery from "@/components/Gallery";
import Hero from "@/components/Hero";
import Location from "@/components/Location";
import Marquee from "@/components/Marquee";
import MotionController from "@/components/MotionController";
import Navbar from "@/components/Navbar";
import Preloader from "@/components/Preloader";
import Reviews from "@/components/Reviews";
import Signature from "@/components/Signature";

export default function Home() {
  return (
    <>
      <MotionController />
      <Preloader />
      <Navbar />
      <main>
        <Hero />
        <Marquee />
        <About />
        <Signature />
        <FullMenu />
        <Gallery />
        <Reviews />
        <Location />
      </main>
      <Footer />
    </>
  );
}
