import Image from "next/image";
import Link from "next/link";
import DeferredProductGrid from "@/components/DeferredProductGrid";
import EnquiryForm from "@/components/EnquiryForm";
import { safeJsonLd } from "@/lib/seo";

const faqs = [
  { question: "What products does Oltimo offer?", answer: "Oltimo lists automotive and industrial lubricants, coolants, diesel exhaust fluid, brake fluid, windshield washer fluid, glass cleaner, greases and specialties." },
  { question: "Does Oltimo offer white label manufacturing?", answer: "Yes. Oltimo lists white label manufacturing among its services. Contact the team to discuss your formulation, packaging and order needs." },
  { question: "Can I enquire about batteries and tyres?", answer: "Yes. Battery and tyre catalogue specifications are being prepared. Share your vehicle or application details with the Oltimo team." },
  { question: "Where is Oltimo located?", answer: "The corporate office is in Sector 12A, Gurugram, and the plant is in Narsinghpur, Gurugram, Haryana." },
] as const;

const shopBy = [
  { name: "Automotive oils", image: "/oltimo/automotive.webp", href: "/lubricants", tag: "Best sellers" },
  { name: "Industrial oils", image: "/oltimo/industrial.webp", href: "/lubricants", tag: "Bulk ready" },
  { name: "Greases & specialties", image: "/oltimo/greases.webp", href: "/lubricants", tag: "Heavy duty" },
  { name: "Batteries", image: "/showcase/battery.webp", href: "/batteries", tag: "On enquiry" },
  { name: "Tyres", image: "/showcase/tyre.webp", href: "/tyres", tag: "On enquiry" },
] as const;

const portfolio = [
  ["Coolants", "/lubricants"], ["Diesel exhaust fluid", "/contact"], ["Brake fluid", "/contact"],
  ["Windshield washer", "/contact"], ["Glass cleaner", "/contact"], ["Greases", "/lubricants"],
] as const;

const services = [
  ["White label manufacturing", "Formulation, blending and packaging under your own brand.", "M4 7h16v13H4zM8 7V4h8v3"],
  ["International orders", "Discuss bulk and export requirements with our team.", "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm-9 9h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"],
  ["PAN India delivery", "Reliable supply to dealers and businesses across India.", "M3 7h11v9H3zM14 10h4l3 3v3h-7M7 19a2 2 0 1 0 0-.01M17 19a2 2 0 1 0 0-.01"],
  ["Industrial lubricants", "Oils and greases for plants, machinery and fleets.", "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm0-5v3m0 12v3M3 12h3m12 0h3M5.6 5.6l2.1 2.1m8.6 8.6 2.1 2.1M5.6 18.4l2.1-2.1m8.6-8.6 2.1-2.1"],
] as const;

const advantages = [
  ["01", "Research & development", "Ongoing formulation work to keep engines and machines protected."],
  ["02", "Custom solutions", "Tailored blending for specific business and fleet needs."],
  ["03", "Quality controls", "Product testing and manufacturing controls at every batch."],
  ["04", "Eco-responsibility", "A stated focus on cleaner formulations and EPR compliance."],
] as const;

const credentials = ["ISO 9001", "ISO 14001", "EPR compliant", "ARAI · coolants", "ASRTU"] as const;

function Heading({ eyebrow, title, text, action, light }: { eyebrow: string; title: string; text?: string; action?: { href: string; label: string }; light?: boolean }) {
  return <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
    <div className="max-w-2xl">
      <p className={`section-label ${light ? "!text-[#ffb36e]" : ""}`}>{eyebrow}</p>
      <h2 className="text-[clamp(1.75rem,3.6vw,2.75rem)] font-extrabold leading-tight">{title}</h2>
      {text && <p className={`mt-3 leading-7 ${light ? "text-[#c9c1b7]" : "text-[var(--muted)]"}`}>{text}</p>}
    </div>
    {action && <Link href={action.href} className="group inline-flex shrink-0 items-center gap-2 text-sm font-bold text-[var(--brand-accent-text)]">{action.label}<span aria-hidden className="transition-transform group-hover:translate-x-1">→</span></Link>}
  </div>;
}

export default function HomePageSections() {
  return <>
    {/* Shop by category */}
    <section id="categories" className="py-14 md:py-20">
      <div className="brand-container">
        <Heading eyebrow="Shop by category" title="Find exactly what you need" action={{ href: "/shop", label: "View all products" }} />
        <div className="o-scroll-x -mx-4 mt-8 gap-4 px-4 pb-2 md:mx-0 md:grid md:grid-cols-3 md:px-0 lg:grid-cols-5">
          {shopBy.map((c) => <Link key={c.name} href={c.href} className="group card-lift relative flex w-[62%] shrink-0 flex-col overflow-hidden rounded-[20px] border border-[var(--border)] bg-[var(--card)] sm:w-[40%] md:w-auto">
            <div className="relative aspect-[4/5] overflow-hidden bg-[var(--surface-raised)]">
              <Image src={c.image} alt="" fill sizes="(max-width: 768px) 62vw, (max-width: 1024px) 33vw, 20vw" className="object-cover transition-transform duration-700 ease-out group-hover:scale-105" />
              <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold text-[#1c1c1c] shadow-sm">{c.tag}</span>
            </div>
            <div className="flex items-center justify-between gap-2 p-4">
              <h3 className="font-bold leading-snug">{c.name}</h3>
              <span aria-hidden className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[var(--surface-raised)] transition-colors group-hover:bg-[#f88828] group-hover:text-[#161616]">→</span>
            </div>
          </Link>)}
        </div>
      </div>
    </section>

    {/* Promo banner */}
    <section className="brand-container">
      <div className="relative grid overflow-hidden rounded-[28px] bg-[#f88828] text-[#161616] md:grid-cols-[1.3fr_1fr]">
        <div aria-hidden className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-white/20" />
        <div className="relative p-7 sm:p-10 lg:p-14">
          <p className="text-xs font-extrabold uppercase tracking-[.18em]">For dealers &amp; distributors</p>
          <h2 className="mt-3 text-[clamp(1.75rem,3.6vw,2.75rem)] font-extrabold leading-tight">Grow your business with Oltimo</h2>
          <p className="mt-3 max-w-md leading-7 text-[#3a2410]">Bulk pricing, white label manufacturing and PAN India supply — talk to our team today.</p>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <Link href="#dealer-enquiry" className="o-btn o-btn-dark">Become a dealer</Link>
            <a href="https://wa.me/919717139396" className="o-btn o-btn-ghost">WhatsApp us</a>
          </div>
        </div>
        <div className="relative hidden min-h-64 md:block"><Image src="/oltimo/industrial.webp" alt="" fill sizes="40vw" className="object-cover" /></div>
      </div>
    </section>

    {/* Featured products */}
    <section id="featured" className="pt-6 md:pt-10">
      <DeferredProductGrid />
    </section>

    {/* Full portfolio chips */}
    <section id="portfolio" className="pb-14 md:pb-20">
      <div className="brand-container">
        <div className="o-card flex flex-col gap-5 p-6 md:flex-row md:items-center md:justify-between md:p-8">
          <div><p className="section-label">Complete portfolio</p><h2 className="text-xl font-extrabold sm:text-2xl">Also from Oltimo</h2></div>
          <div className="flex flex-wrap gap-2">{portfolio.map(([n, h]) => <Link key={n} href={h} className="o-chip">{n}</Link>)}</div>
        </div>
      </div>
    </section>

    {/* Services */}
    <section id="services" className="bg-[var(--surface-raised)] py-14 md:py-20">
      <div className="brand-container">
        <Heading eyebrow="What we do" title="Manufacturing & supply built around you" action={{ href: "/services", label: "All services" }} />
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {services.map(([name, detail, d]) => <div key={name} className="o-card card-lift p-6">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-[var(--accent-soft)] text-[var(--brand-accent-text)]"><svg aria-hidden width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg></span>
            <h3 className="mt-5 text-lg font-bold">{name}</h3>
            <p className="mt-2 text-sm leading-6 text-[var(--muted)]">{detail}</p>
          </div>)}
        </div>
      </div>
    </section>

    {/* Why Oltimo */}
    <section id="why-oltimo" className="o-hero-glow relative overflow-hidden py-16 text-white md:py-24">
      <div aria-hidden className="o-grid-lines absolute inset-0" />
      <div className="brand-container relative grid gap-12 lg:grid-cols-[.9fr_1.1fr] lg:items-center">
        <div>
          <Heading light eyebrow="Why Oltimo" title="A quality-first approach to every drop" text="From R&D to the final seal, every product is built to protect what keeps you moving." />
          <Link href="/about" className="o-btn o-btn-primary mt-8">Our story</Link>
        </div>
        <div className="grid gap-px overflow-hidden rounded-[24px] border border-white/10 bg-white/10 sm:grid-cols-2">
          {advantages.map(([n, name, detail]) => <div key={name} className="bg-[#161616] p-6 sm:p-7">
            <span className="text-sm font-extrabold text-[#f88828]">{n}</span>
            <h3 className="mt-4 text-lg font-bold">{name}</h3>
            <p className="mt-2 text-sm leading-6 text-[#b3aaa0]">{detail}</p>
          </div>)}
        </div>
      </div>
    </section>

    {/* Credentials marquee */}
    <section id="certifications" aria-label="Certifications" className="overflow-hidden border-b border-[var(--border)] py-8">
      <div className="o-marquee gap-12 pr-12">
        {[...credentials, ...credentials, ...credentials, ...credentials].map((c, i) => <span key={i} aria-hidden={i >= credentials.length} className="flex items-center gap-12 whitespace-nowrap text-xl font-extrabold tracking-tight text-[var(--muted)] sm:text-2xl">{c}<span className="text-[#f88828]">★</span></span>)}
      </div>
    </section>

    {/* Dealer enquiry */}
    <section id="dealer-enquiry" className="py-14 md:py-20">
      <div className="brand-container grid gap-10 lg:grid-cols-[.85fr_1.15fr]">
        <div>
          <Heading eyebrow="Dealers & distributors" title="Start a business enquiry" text="Tell us what you need, where you operate and how we can reach you. Our team usually responds within one business day." />
          <ul className="mt-8 grid gap-3 text-sm">
            {["White label & private label", "Bulk and fleet supply", "Distributor partnerships"].map((t) => <li key={t} className="flex items-center gap-3"><span aria-hidden className="grid h-6 w-6 place-items-center rounded-full bg-[var(--accent-soft)] text-xs text-[var(--brand-accent-text)]">✓</span>{t}</li>)}
          </ul>
        </div>
        <div className="o-card p-5 shadow-[var(--shadow)] sm:p-8"><EnquiryForm defaultType="dealership" source="homepage-dealer" /></div>
      </div>
    </section>

    {/* FAQ + resources */}
    <section id="faqs" className="bg-[var(--surface-raised)] py-14 md:py-20">
      <div className="brand-container grid gap-10 lg:grid-cols-[.8fr_1.2fr]">
        <div>
          <Heading eyebrow="FAQs" title="Questions, answered" />
          <div className="mt-8 grid gap-3">
            <a href="https://oltimo.co.in/wp-content/uploads/2026/07/Oltima-Brochure-Web-File-1.pdf" target="_blank" rel="noopener noreferrer" className="o-card flex items-center justify-between gap-3 p-5 font-semibold hover:border-[#f88828]">Download company brochure <span aria-hidden>↗</span></a>
            <a href="https://oltimo.co.in/blog/" target="_blank" rel="noopener noreferrer" className="o-card flex items-center justify-between gap-3 p-5 font-semibold hover:border-[#f88828]">Read the Oltimo blog <span aria-hidden>↗</span></a>
          </div>
        </div>
        <div className="grid gap-3">
          {faqs.map(({ question, answer }, i) => <details key={question} className="o-faq o-card px-5 sm:px-6" open={i === 0}>
            <summary className="flex min-h-16 items-center justify-between gap-4 py-4 font-bold">{question}<span aria-hidden className="o-faq-icon grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[var(--surface-raised)] text-lg">+</span></summary>
            <p className="pb-5 text-sm leading-7 text-[var(--muted)]">{answer}</p>
          </details>)}
        </div>
      </div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqs.map(({ question, answer }) => ({ "@type": "Question", name: question, acceptedAnswer: { "@type": "Answer", text: answer } })) }) }} />
    </section>

    {/* Contact CTA */}
    <section id="contact" className="py-14 md:py-20">
      <div className="brand-container">
        <div className="grid gap-8 rounded-[28px] bg-[#161616] p-7 text-white sm:p-10 lg:grid-cols-[1.2fr_1fr] lg:p-14">
          <div>
            <p className="section-label !text-[#ffb36e]">Talk to Oltimo</p>
            <h2 className="text-[clamp(1.75rem,3.6vw,2.75rem)] font-extrabold leading-tight">Ready to discuss your requirements?</h2>
            <p className="mt-3 max-w-md leading-7 text-[#c9c1b7]">Call, message or send your enquiry — our team is here to help you choose the right product.</p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <a href="https://wa.me/919717139396" className="o-btn o-btn-primary">WhatsApp +91 97171 39396</a>
              <Link href="/contact" className="o-btn o-btn-ghost">Contact page</Link>
            </div>
          </div>
          <address className="grid gap-4 not-italic sm:grid-cols-2 lg:grid-cols-1">
            <div className="rounded-2xl border border-white/10 p-5"><h3 className="text-sm font-bold text-[#ffb36e]">Corporate office</h3><p className="mt-2 text-sm leading-6 text-[#d6cfc6]">SCO-37, Sector 12A, Ground Floor, HUDA Market, Old Delhi Gurgaon Road, Gurugram 122001</p></div>
            <div className="rounded-2xl border border-white/10 p-5"><h3 className="text-sm font-bold text-[#ffb36e]">Manufacturing plant</h3><p className="mt-2 text-sm leading-6 text-[#d6cfc6]">39th Milestone, NH8, Opp. Bestech Cyber Park, Narsinghpur, Gurugram 122004</p></div>
          </address>
        </div>
      </div>
    </section>
  </>;
}
