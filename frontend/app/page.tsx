import Header from "@/components/Header";
import Footer from "@/components/Footer";
import MobileCartBar from "@/components/MobileCartBar";
import HomeHeroSlider from "@/components/HomeHeroSlider";
import HomePageSections from "@/components/HomePageSections";

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--background)] text-[var(--foreground)]">
      <Header />
      <main className="flex-1 pb-20 lg:pb-0">
        <HomeHeroSlider />
        <HomePageSections />
      </main>
      <Footer />
      <MobileCartBar />
    </div>
  );
}
