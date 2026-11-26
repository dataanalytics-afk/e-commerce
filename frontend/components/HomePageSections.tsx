import Image from "next/image";
import Link from "next/link";
import DeferredProductGrid from "@/components/DeferredProductGrid";
import EnquiryForm from "@/components/EnquiryForm";
import { safeJsonLd } from "@/lib/seo";

const wrap = "mx-auto max-w-7xl px-5 md:px-8";
const card = "rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6";
const faqs = [
  { question: "What products does Oltimo offer?", answer: "Oltimo lists automotive and industrial lubricants, coolants, diesel exhaust fluid, brake fluid, windshield washer fluid, glass cleaner, greases and specialties." },
  { question: "Does Oltimo offer white label manufacturing?", answer: "Yes. Oltimo lists white label manufacturing among its services. Contact the team to discuss your formulation, packaging and order needs." },
  { question: "Can I enquire about batteries and tyres?", answer: "Yes. Battery and tyre catalogue specifications are being prepared. Share your vehicle or application details with the Oltimo team." },
  { question: "Where is Oltimo located?", answer: "The corporate office is in Sector 12A, Gurugram, and the plant is in Narsinghpur, Gurugram, Haryana." },
] as const;
const portfolio = [
  ["Lubricants", "Automotive and industrial oils", "/lubricants"],
  ["Coolants", "Automotive cooling applications", "/lubricants"],
  ["Diesel exhaust fluid", "Enquire about available configurations", "/contact"],
  ["Brake fluid", "Enquire about available configurations", "/contact"],
  ["Windshield washer fluid", "Vehicle care products", "/contact"],
  ["Glass cleaner", "Vehicle care products", "/contact"],
  ["Greases & specialties", "Industrial and vehicle applications", "/lubricants"],
] as const;
const services = [
  ["White label manufacturing", "Formulation and packaging for your brand."],
  ["International orders", "Discuss bulk and export requirements with the team."],
  ["PAN India delivery", "Supply enquiries from across India."],
  ["Industrial lubricants", "Oils and greases for industrial applications."],
  ["Automotive lubricants", "Products for vehicles and equipment."],
] as const;
const advantages = [
  ["Research & development", "Oltimo describes ongoing formulation work."],
  ["Custom solutions", "Tailored blending for business needs."],
  ["Quality controls", "Product testing and manufacturing controls."],
  ["Eco-responsibility", "A stated focus on cleaner formulations."],
] as const;
const credentials = ["ISO 9001", "ISO 14001", "EPR compliant", "ARAI Â· coolants", "ASRTU"] as const;

function Heading({ eyebrow, title, text }: { eyebrow: string; title: string; text?: string }) {
  return <div className="max-w-3xl"><p className="text-xs font-bold uppercase tracking-[.18em] text-[var(--accent)]">{eyebrow}</p><h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">{title}</h2>{text && <p className="mt-4 leading-7 opacity-80">{text}</p>}</div>;
}

export default function HomePageSections() {
  return <>
    <section id="categories" className="py-16 md:py-24"><div className={wrap}><Heading eyebrow="Find your category" title="Three routes to the right product" text="Browse the current lubricant catalogue or ask the team about batteries and tyres." /><div className="mt-9 grid gap-5 md:grid-cols-3">
      {[
        { name: "Lubricants", image: "/oltimo/automotive.webp", href: "/lubricants", alt: "Oltimo lubricant product", detail: "Automotive oils, industrial oils, greases and specialties.", note: "Catalogue available" },
        { name: "Batteries", image: "/showcase/battery.webp", href: "/batteries", alt: "Illustrative battery", detail: "Tell us your vehicle or application requirements.", note: "Illustrative image Â· catalogue pending" },
        { name: "Tyres", image: "/showcase/tyre.webp", href: "/tyres", alt: "Illustrative tyre", detail: "Share your vehicle and size requirements.", note: "Illustrative image Â· catalogue pending" },
      ].map((item) => <Link key={item.name} href={item.href} className="group overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--card)] transition-transform duration-250 hover:-translate-y-1"><div className="relative h-56 bg-[#eee9e0]"><Image src={item.image} alt={item.alt} fill sizes="(max-width: 768px) 100vw, 33vw" className="object-contain p-3" /></div><div className="p-6"><p className="text-xs font-bold uppercase tracking-wider text-[var(--accent)]">{item.note}</p><h3 className="mt-3 text-2xl font-bold">{item.name}</h3><p className="mt-2 text-sm leading-6 opacity-80">{item.detail}</p><span className="mt-5 inline-block font-semibold underline-offset-4 group-hover:underline">Explore {item.name.toLowerCase()} â†’</span></div></Link>)}
    </div></div></section>

    <section id="about" className="bg-[var(--surface-raised)] py-16 md:py-24"><div className={`${wrap} grid gap-10 lg:grid-cols-[1.1fr_.9fr] lg:items-center`}><div><Heading eyebrow="About Oltimo" title="Lubrication and chemical solutions for modern work" text="Oltimo Lubes and Chemicals Pvt. Ltd. describes a focus on quality, innovation and customer satisfaction across industrial and automotive applications." /><Link href="/about" className="mt-7 inline-flex min-h-11 items-center font-semibold text-[var(--accent)] underline-offset-4 hover:underline">Get to know Oltimo â†’</Link></div><div className="relative min-h-72 overflow-hidden rounded-2xl bg-[#e6dfd3]"><Image src="/oltimo/industrial.webp" alt="Oltimo industrial lubricant product" fill sizes="(max-width: 1024px) 100vw, 45vw" className="object-contain p-8" /></div></div></section>

    <section id="portfolio" className="py-16 md:py-24"><div className={wrap}><Heading eyebrow="Core portfolio" title="Products for protection, performance and care" text="The range below reflects categories published by Oltimo. Contact the team for current specifications and availability." /><div className="mt-9 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{portfolio.map(([name, detail, href], index) => <Link key={name} href={href} className={`${card} group transition-transform duration-250 hover:-translate-y-1`}><span className="text-xs font-bold text-[var(--accent)]">0{index + 1}</span><h3 className="mt-6 text-lg font-bold">{name}</h3><p className="mt-2 text-sm opacity-75">{detail}</p><span className="mt-5 inline-block text-sm font-semibold text-[var(--accent)]">Explore â†’</span></Link>)}</div></div></section>

    <section id="services" className="bg-[var(--surface-raised)] py-16 md:py-24"><div className={wrap}><Heading eyebrow="What we do" title="Manufacturing and supply built around your needs" /><div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{services.map(([name, detail]) => <div key={name} className={card}><h3 className="text-xl font-bold">{name}</h3><p className="mt-3 text-sm leading-6 opacity-80">{detail}</p></div>)}</div></div></section>

    <section id="why-oltimo" className="bg-[#202020] py-16 text-[#faf8f4] md:py-24"><div className={wrap}><Heading eyebrow="Why Oltimo" title="A quality first approach" text="Oltimo describes these priorities on its current company site." /><div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{advantages.map(([name, detail]) => <div key={name} className="rounded-2xl border border-white/25 p-6"><h3 className="text-lg font-bold text-[#ffad6b]">{name}</h3><p className="mt-3 text-sm leading-6">{detail}</p></div>)}</div></div></section>

    <section id="featured" className="py-16 md:py-24"><div className={wrap}><Heading eyebrow="Shop the catalogue" title="Explore Oltimo products" text="See products currently listed in the store. Ask our team if you need a grade, size or quantity that is not shown." /></div><DeferredProductGrid /></section>

    <section id="certifications" className="bg-[var(--surface-raised)] py-16 md:py-24"><div className={wrap}><Heading eyebrow="Quality & compliance" title="Credentials displayed by Oltimo" text="The existing site lists these certifications and approvals. Ask the team for current certificates and scope." /><div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">{credentials.map((name) => <div key={name} className="rounded-xl border border-[var(--border)] p-5"><span className="text-lg font-bold text-[var(--accent)]">{name}</span></div>)}</div></div></section>

    <section id="partners" className="py-12"><div className={wrap}><Heading eyebrow="Trusted partners" title="Working with businesses across the industry" text="Oltimo features partner logos on its existing website. Logo use on this site awaits partner permission." /></div></section>

    <section id="dealer-enquiry" className="bg-[var(--surface-raised)] py-16 md:py-24"><div className={`${wrap} grid gap-10 lg:grid-cols-[.85fr_1.15fr]`}><div><Heading eyebrow="Dealers & distributors" title="Start a business enquiry" text="Tell Oltimo what you need, where you operate and how the team can contact you." /><p className="mt-6 text-sm opacity-75">For white label, bulk and distribution enquiries.</p></div><EnquiryForm defaultType="dealership" source="homepage-dealer" /></div></section>

    <section id="resources" className="py-16 md:py-24"><div className={wrap}><Heading eyebrow="Resources" title="Learn more about Oltimo" /><div className="mt-8 grid gap-4 md:grid-cols-2"><div className={card}><p className="text-xs font-bold uppercase tracking-wider text-[var(--accent)]">Company brochure</p><h3 className="mt-3 text-xl font-bold">Explore the published range</h3><p className="mt-2 text-sm opacity-80">Read the corporate brochure hosted on Oltimoâ€™s existing site.</p><a href="https://oltimo.co.in/wp-content/uploads/2026/07/Oltima-Brochure-Web-File-1.pdf" target="_blank" rel="noopener noreferrer" className="mt-5 inline-flex min-h-11 items-center font-semibold text-[var(--accent)] underline">Open brochure PDF â†—</a></div><div className={card}><p className="text-xs font-bold uppercase tracking-wider text-[var(--accent)]">From the blog</p><h3 className="mt-3 text-xl font-bold">Product and company updates</h3><p className="mt-2 text-sm opacity-80">Visit Oltimoâ€™s published blog for its latest posts.</p><a href="https://oltimo.co.in/blog/" target="_blank" rel="noopener noreferrer" className="mt-5 inline-flex min-h-11 items-center font-semibold text-[var(--accent)] underline">Visit the blog â†—</a></div></div></div></section>

    <section id="faqs" className="bg-[var(--surface-raised)] py-16 md:py-24"><div className={wrap}><Heading eyebrow="FAQs" title="Common questions" /><div className="mt-8 grid gap-4 md:grid-cols-2">{faqs.map(({ question, answer }) => <div key={question} className={card}><h3 className="font-bold">{question}</h3><p className="mt-3 text-sm leading-6 opacity-80">{answer}</p></div>)}</div></div><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqs.map(({ question, answer }) => ({ "@type": "Question", name: question, acceptedAnswer: { "@type": "Answer", text: answer } })) }) }} /></section>

    <section id="contact" className="bg-[#202020] py-16 text-[#faf8f4] md:py-24"><div className={wrap}><Heading eyebrow="Contact" title="Talk to Oltimo" /><div className="mt-9 grid gap-6 lg:grid-cols-2"><address className="not-italic"><h3 className="font-bold text-[#ffad6b]">Corporate office</h3><p className="mt-2 leading-7">SCO-37, Sector 12A, Ground Floor, HUDA Market, Old Delhi Gurgaon Road, Gurugram 122001, Haryana</p><h3 className="mt-7 font-bold text-[#ffad6b]">Manufacturing plant</h3><p className="mt-2 leading-7">39th Milestone, NH8, Opposite Bestech Cyber Park, Narsinghpur, Gurugram 122004, Haryana</p></address><div><p className="text-lg font-bold">Ready to discuss your requirements?</p><p className="mt-3 opacity-80">Call, message or send your enquiry to the Oltimo team.</p><div className="mt-6 flex flex-wrap gap-3"><a href="https://wa.me/919717139396" className="inline-flex min-h-12 items-center rounded-md bg-[#f88828] px-5 font-bold text-[#202020]">WhatsApp +91 97171 39396</a><Link href="/contact" className="inline-flex min-h-12 items-center rounded-md border border-white px-5 font-bold">Contact page</Link></div></div></div></div></section>
  </>;
}

