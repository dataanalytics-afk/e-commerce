import type { Metadata } from "next";
import SiteShell, { PageBanner } from "@/components/SiteShell";
import EnquiryForm from "@/components/EnquiryForm";
import { absoluteUrl, safeJsonLd } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Contact — Oltimo Lubes & Chemicals",
  description: "Call, WhatsApp or visit Oltimo in Gurgaon for orders, dealership and bulk enquiries.",
  alternates: { canonical: "/contact" },
};

const PHONE = "+91 97171 39396";
const PHONE_LINK = "tel:+919717139396";
const WHATSAPP = "https://wa.me/919717139396";

const OFFICES = [
  {
    title: "Corporate office",
    lines: ["SCO – 37, Sec 12A, Ground Floor", "HUDA Market, Old Delhi Gurgaon Road", "Gurgaon – 122001, Haryana"],
    map: "https://www.google.com/maps/search/?api=1&query=SCO+37+Sector+12A+HUDA+Market+Gurgaon",
  },
  {
    title: "Plant / factory",
    lines: ["39th Milestone, NH8, Gurugram", "Opp. Bestech Cyber Park", "Narsinghpur – 122004, Haryana"],
    map: "https://www.google.com/maps/search/?api=1&query=Narsinghpur+NH8+Gurugram+122004",
  },
];

export default function ContactPage() {
  return (
    <SiteShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd({ "@context": "https://schema.org", "@type": "LocalBusiness", name: "Oltimo Lubes & Chemicals Pvt. Ltd.", url: absoluteUrl("/contact"), telephone: PHONE, address: { "@type": "PostalAddress", streetAddress: "SCO 37, Sector 12A, HUDA Market, Old Delhi Gurgaon Road", addressLocality: "Gurugram", postalCode: "122001", addressRegion: "Haryana", addressCountry: "IN" } }) }} />
      <PageBanner
        eyebrow="Contact"
        title="Talk to a lubrication expert"
        intro="Orders, dealership enquiries, bulk supply and custom blends."
      />

      <section className="py-14 md:py-20">
        <div className="mx-auto grid max-w-7xl gap-6 px-4 sm:px-6 lg:grid-cols-3 lg:px-8">
          <div className="flex flex-col rounded-2xl bg-gray-950 p-7 text-white lg:row-span-2">
            <h2 className="text-xl font-semibold">Quickest: WhatsApp or call</h2>
            <a href={PHONE_LINK} className="mt-8 text-3xl font-bold tracking-tight text-amber-400 hover:text-amber-300">
              {PHONE}
            </a>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row lg:flex-col">
              <a href={WHATSAPP} target="_blank" rel="noopener noreferrer" className="btn-primary px-6 py-3 text-center text-sm">
                Chat on WhatsApp
              </a>
              <a
                href={PHONE_LINK}
                className="rounded-full border border-white/25 px-6 py-3 text-center text-sm font-semibold text-white transition-colors hover:bg-white/10"
              >
                Call now
              </a>
            </div>
            <ul className="mt-auto space-y-2 pt-10 text-sm text-gray-400">
              <li>• Dealership & distributor enquiries</li>
              <li>• Bulk and industrial supply</li>
              <li>• White labelling & export orders</li>
            </ul>
          </div>

          {OFFICES.map((o) => (
            <div key={o.title} data-reveal className="rounded-2xl border border-gray-200 bg-white p-7 lg:col-span-2">
              <h2 className="text-lg font-semibold">{o.title}</h2>
              <address className="mt-3 not-italic leading-relaxed text-gray-600">
                {o.lines.map((l) => (
                  <span key={l} className="block">
                    {l}
                  </span>
                ))}
              </address>
              <a
                href={o.map}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-5 inline-block text-sm font-semibold text-amber-700 hover:underline"
              >
                Open in Google Maps →
              </a>
            </div>
          ))}
        </div>
      </section>

      <section id="enquiry" className="scroll-mt-20 pb-20">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 lg:grid-cols-5 lg:px-8">
          <div className="lg:col-span-2">
            <p className="section-label">Send an enquiry</p>
            <h2 className="text-2xl font-bold tracking-tight md:text-3xl">Bulk, dealership or export?</h2>
            <p className="mt-3 text-gray-600">
              Tell us what you need and our team will call you back with pricing and availability.
            </p>
          </div>
          <div className="lg:col-span-3">
            <EnquiryForm source="contact" />
          </div>
        </div>
      </section>
    </SiteShell>
  );
}
