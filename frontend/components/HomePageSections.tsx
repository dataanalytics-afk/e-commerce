import Image from "next/image";
import Link from "next/link";
import ProductGrid from "@/components/ProductGrid";
import EnquiryForm from "@/components/EnquiryForm";

const faqs = [
  { question: "What lubricants does Oltimo make?", answer: "Oltimo lists automotive engine oils, gear oils and coolants, plus industrial hydraulic oils, compressor oils, greases and specialty lubricants." },
  { question: "Does Oltimo offer white-label manufacturing?", answer: "Yes. Oltimo lists white-label formulation, packaging, branding and bulk production for businesses." },
  { question: "Where is Oltimo located?", answer: "The corporate office is in Sector 12A, Gurgaon, Haryana. The manufacturing facility is in Narsinghpur, Gurugram, Haryana." },
  { question: "How can I contact Oltimo?", answer: "Call +91 97171 39396 or email info@oltimolubes.com. The old site lists business hours as Monday to Saturday, 9:00 AM to 6:30 PM." },
] as const;

const certifications = [
  { name: "ARAI", detail: "Automotive coolant certification listed on the old website" },
  { name: "ASRTU", detail: "Approval listed on the old website" },
  { name: "ISO 9001", detail: "Certification listed on the old website" },
  { name: "ISO 14001", detail: "Certification listed on the old website" },
  { name: "EPR", detail: "Compliance listed on the old website" },
] as const;

const wrap = "mx-auto max-w-7xl px-5 md:px-8";

function Heading({ eyebrow, title, text, inverse = false }: { eyebrow: string; title: string; text?: string; inverse?: boolean }) {
  return <div className="max-w-3xl"><p className={`text-xs font-bold uppercase tracking-[.18em] ${inverse ? "text-amber-300" : "text-amber-600 dark:text-amber-400"}`}>{eyebrow}</p><h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">{title}</h2>{text && <p className={`mt-4 leading-7 ${inverse ? "text-slate-200" : "text-gray-600 dark:text-slate-300"}`}>{text}</p>}</div>;
}

export default function HomePageSections() {
  return <>
    <section id="about" className="py-16 md:py-24"><div className={`${wrap} grid gap-10 lg:grid-cols-[1.2fr_.8fr] lg:items-center`}>
      <div><Heading eyebrow="About Oltimo" title="Made for the machines that keep work moving" text="Oltimo Lubes and Chemicals Pvt. Ltd. manufactures automotive and industrial lubricants. Its stated mission is to produce quality lubricants through advanced technology, quality control and continuous innovation." /><Link href="/about" className="mt-7 inline-flex min-h-11 items-center font-semibold text-amber-700 underline-offset-4 hover:underline dark:text-amber-300">More about Oltimo →</Link></div>
      <div className="rounded-3xl border border-gray-200 bg-white p-8 dark:bg-[#142238]"><p className="text-sm font-semibold text-amber-700 dark:text-amber-300">Haryana, India</p><p className="mt-3 text-lg font-semibold">Corporate office in Gurgaon</p><p className="mt-2 text-gray-600 dark:text-slate-300">Manufacturing facility in Narsinghpur, Gurugram.</p><p className="mt-5 text-sm text-gray-600 dark:text-slate-300">Oltimo also lists white-label manufacturing and international orders among its services.</p></div>
    </div></section>

    <section id="categories" className="bg-gray-50 py-16 md:py-24"><div className={wrap}><Heading eyebrow="Product categories" title="Three ways to find what you need" text="Browse Oltimo lubricants now. For batteries and tyres, share your requirements while the catalogue details are prepared." /><div className="mt-9 grid gap-5 md:grid-cols-3">
      <Link href="/lubricants" className="group overflow-hidden rounded-3xl border border-gray-200 bg-white dark:bg-[#142238]"><div className="relative h-48 bg-slate-200"><Image src="/oltimo/automotive.webp" alt="Oltimo UTTO Plus tractor transmission oil" fill sizes="(max-width: 768px) 100vw, 33vw" className="object-cover" /></div><div className="p-6"><h3 className="text-xl font-bold">Lubricants</h3><p className="mt-2 text-sm text-gray-600 dark:text-slate-300">Automotive oils, industrial oils, greases and specialties.</p><span className="mt-4 inline-block text-sm font-semibold text-amber-700 dark:text-amber-300">Browse products →</span></div></Link>
      {([{ name: "Batteries", href: "/batteries", image: "/showcase/battery.webp", alt: "Illustrative automotive battery" }, { name: "Tyres", href: "/tyres", image: "/showcase/tyre.webp", alt: "Illustrative vehicle tyre" }] as const).map((item) => <div key={item.name} className="overflow-hidden rounded-3xl border border-gray-200 bg-white dark:bg-[#142238]"><div className="relative h-48 bg-slate-200 dark:bg-[#23344d]"><Image src={item.image} alt={item.alt} fill sizes="(max-width: 768px) 100vw, 33vw" className="object-contain p-3" /></div><div className="p-6"><h3 className="text-xl font-bold">{item.name}</h3><p className="mt-2 text-sm text-gray-600 dark:text-slate-300">Ask our team about options for your vehicle or application.</p><Link href={item.href} className="mt-4 inline-block text-sm font-semibold text-amber-700 dark:text-amber-300">Explore {item.name.toLowerCase()} →</Link><p className="mt-3 text-xs text-gray-600 dark:text-slate-400">Illustrative image · TODO: Confirm product specifications and availability.</p></div></div>)}
    </div></div></section>

    <section id="featured" className="py-16 md:py-20"><div className={wrap}><Heading eyebrow="Products" title="Shop Oltimo products" text="Browse the products available in the current store catalogue." /><p className="mt-3 text-sm text-gray-600 dark:text-slate-300">TODO: Mark featured and best-selling products after sales data or an approved selection is available.</p></div><ProductGrid /></section>

    <section id="why-oltimo" className="bg-[#101a2b] py-16 text-white md:py-24"><div className={wrap}><Heading inverse eyebrow="Why Oltimo" title="Manufacturing and supply in one place" text="The company describes quality control, formulation work, white-label manufacturing and PAN India supply on its existing site." /><div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{[
      ["Manufacturing", "Automotive and industrial lubricant production"], ["Quality control", "Testing criteria for temperature reliability"], ["Custom solutions", "Blending and packaging for business needs"], ["Delivery", "PAN India supply listed by Oltimo"],
    ].map(([title, detail]) => <div key={title} className="rounded-2xl border border-white/20 p-6"><h3 className="text-lg font-semibold text-amber-300">{title}</h3><p className="mt-2 text-sm leading-6 text-slate-200">{detail}</p></div>)}</div></div></section>

    <section id="applications" className="py-16 md:py-24"><div className={wrap}><Heading eyebrow="Applications" title="For vehicles, farms and industry" text="Oltimo lists automotive, industrial, agriculture, construction and transportation among the sectors it serves." /><div className="mt-8 flex flex-wrap gap-3">{["Passenger cars", "Motorcycles", "Commercial vehicles", "Tractors", "Industrial equipment", "Construction", "Transportation"].map((item) => <span key={item} className="rounded-full border border-gray-200 bg-white px-5 py-3 text-sm font-medium dark:bg-[#142238]">{item}</span>)}</div></div></section>

    <section id="certifications" className="bg-gray-50 py-16 md:py-24"><div className={wrap}><Heading eyebrow="Certifications & approvals" title="Credentials listed by Oltimo" text="These names appear on Oltimo's old website. Certificate numbers and current validity should be verified before adding more detail." /><div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">{certifications.map((item) => <div key={item.name} className="rounded-2xl border border-gray-200 bg-white p-5 dark:bg-[#142238]"><h3 className="font-bold text-amber-700 dark:text-amber-300">{item.name}</h3><p className="mt-2 text-xs leading-5 text-gray-600 dark:text-slate-300">{item.detail}</p></div>)}</div></div></section>

    <section id="dealer-enquiry" className="py-16 md:py-24"><div className={`${wrap} grid gap-10 lg:grid-cols-[.85fr_1.15fr]`}><div><Heading eyebrow="Dealers & distributors" title="Talk to Oltimo about business supply" text="The old site invites white-label, bulk and international order enquiries. Submit your requirements and the team can follow up." /><p className="mt-6 text-sm text-gray-600 dark:text-slate-300">TODO: Add an approved dealer and distributor directory when locations and contacts are supplied.</p></div><EnquiryForm defaultType="dealership" source="homepage-dealer" /></div></section>

    <section id="testimonials" className="bg-gray-50 py-12"><div className={wrap}><Heading eyebrow="Customer testimonials" title="Customer stories" /><p className="mt-4 text-sm text-gray-600 dark:text-slate-300">TODO: Add verified customer testimonials when approved quotes are available. The old site does not publish customer quotes.</p></div></section>

    <section id="faqs" className="py-16 md:py-24"><div className={wrap}><Heading eyebrow="FAQs" title="Common questions" /><div className="mt-8 grid gap-4 md:grid-cols-2">{faqs.map((item) => <div key={item.question} className="rounded-2xl border border-gray-200 bg-white p-6 dark:bg-[#142238]"><h3 className="font-semibold">{item.question}</h3><p className="mt-2 text-sm leading-6 text-gray-600 dark:text-slate-300">{item.answer}</p></div>)}</div></div><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqs.map(({ question, answer }) => ({ "@type": "Question", name: question, acceptedAnswer: { "@type": "Answer", text: answer } })) }) }} /></section>

    <section id="contact" className="bg-[#101a2b] py-16 text-white md:py-24"><div className={`${wrap} grid gap-8 lg:grid-cols-2`}><div><Heading inverse eyebrow="Contact" title="Reach Oltimo in Haryana" /><address className="mt-7 space-y-3 not-italic text-sm leading-6 text-slate-200"><p><strong className="text-white">Office:</strong> SCO – 37, Sec 12A, Ground Floor, HUDA Market, Old Delhi Gurgaon Road, Gurgaon – 122001, Haryana</p><p><strong className="text-white">Plant:</strong> 39th Milestone, NH8, Opp. Bestech Cyber Park, Narsinghpur – 122004, Haryana</p><p><a className="underline" href="tel:+919717139396">+91 97171 39396</a> · <a className="underline" href="mailto:info@oltimolubes.com">info@oltimolubes.com</a></p></address><div className="mt-6 flex flex-wrap gap-3"><a className="inline-flex min-h-11 items-center rounded-full bg-amber-400 px-5 font-semibold text-slate-950" href="https://wa.me/919717139396">WhatsApp Oltimo</a><Link className="inline-flex min-h-11 items-center rounded-full border border-white/40 px-5 font-semibold" href="/contact">Contact page</Link></div></div><iframe title="Map to Oltimo corporate office in Gurgaon" loading="lazy" referrerPolicy="no-referrer-when-downgrade" className="min-h-[280px] w-full rounded-2xl border-0 bg-slate-700" src="https://www.google.com/maps?q=SCO%2037%20Sector%2012A%20HUDA%20Market%20Gurgaon&output=embed" /></div></section>
  </>;
}
