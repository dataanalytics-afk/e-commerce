import type { Metadata } from "next";
import SiteShell, { PageBanner } from "@/components/SiteShell";
import Stats from "@/components/Stats";
import AboutSection from "@/components/AboutSection";
import WhyUs from "@/components/WhyUs";
import Certifications from "@/components/Certifications";
import TreadDivider from "@/components/TreadDivider";

export const metadata: Metadata = {
  title: "About — Oltimo Lubes & Chemicals",
  description: "Oltimo Lubes & Chemicals, Gurgaon: ISO-certified manufacturing of industrial and automotive lubricants.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <SiteShell>
      <PageBanner
        eyebrow="About Oltimo"
        title="Lubrication engineered in Gurgaon"
        intro="An ISO-certified plant, ARAI and ASRTU approvals, and a team that blends for the conditions your machines actually face."
      />
      <div className="pt-16">
        <Stats />
      </div>
      <div data-reveal>
        <AboutSection />
      </div>
      <TreadDivider />
      <div data-reveal>
        <WhyUs />
      </div>
      <div data-reveal>
        <Certifications />
      </div>
    </SiteShell>
  );
}
