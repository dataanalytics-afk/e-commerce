import type { Metadata } from "next";
import SiteShell, { PageBanner } from "@/components/SiteShell";
import Services from "@/components/Services";
import EnquiryForm from "@/components/EnquiryForm";

export const metadata: Metadata = {
  title: "Services — Oltimo white labelling, exports & bulk supply",
  description: "Private-label lubricant manufacturing, international orders and bulk industrial supply from Oltimo.",
  alternates: { canonical: "/services" },
};

const STEPS = [
  { title: "Tell us the requirement", desc: "Application, machine or vehicle type, volumes and packaging." },
  { title: "Formulation & sample", desc: "We match or custom-blend a grade and send samples for approval." },
  { title: "Branding & packing", desc: "Your label, your pack sizes — from 1 L bottles to 210 L barrels." },
  { title: "Production & dispatch", desc: "Quality-checked batches shipped across India or exported." },
];

export default function ServicesPage() {
  return (
    <SiteShell>
      <PageBanner
        eyebrow="Services"
        title="Your brand, our blending"
        intro="White labelling, bulk industrial supply and exports — backed by an ISO-certified plant."
      />
      <Services />
      <section className="py-16 md:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="section-label">How it works</p>
          <h2 className="mb-10 text-3xl font-bold tracking-tight md:text-4xl">From enquiry to dispatch</h2>
          <ol className="grid gap-6 md:grid-cols-4">
            {STEPS.map((s, i) => (
              <li key={s.title} data-reveal className="relative rounded-2xl border border-gray-200 bg-white p-6">
                <span className="mb-4 flex h-9 w-9 items-center justify-center rounded-full bg-gray-950 font-mono text-sm text-amber-400">
                  {i + 1}
                </span>
                <h3 className="mb-1 font-semibold">{s.title}</h3>
                <p className="text-sm leading-relaxed text-gray-600">{s.desc}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
      <section id="enquiry" className="scroll-mt-20 bg-white py-16 md:py-20">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 lg:grid-cols-5 lg:px-8">
          <div className="lg:col-span-2">
            <p className="section-label">Start a project</p>
            <h2 className="text-2xl font-bold tracking-tight md:text-3xl">Tell us about your requirement</h2>
            <p className="mt-3 text-gray-600">White label, bulk or export — we&apos;ll come back with a sample plan and pricing.</p>
          </div>
          <div className="lg:col-span-3">
            <EnquiryForm source="services" defaultType="white_label" />
          </div>
        </div>
      </section>
    </SiteShell>
  );
}
