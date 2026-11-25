import Image from "next/image";
import Link from "next/link";

export default function Footer() {
  return <footer className="brand-footer">
    <div className="brand-container grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.1fr]">
      <div><Link href="/" aria-label="Oltimo home" className="brand-footer-logo"><Image src="/brand/oltimo-logo-original.jpg" alt="" width={887} height={207} sizes="180px" className="h-auto w-[180px]" /></Link><p className="mt-5 max-w-xs text-sm leading-7">Lubricants and chemical solutions from Gurugram. Explore the range or tell us what your vehicle or business needs.</p><a className="mt-5 inline-flex min-h-11 items-center font-semibold underline underline-offset-4" href="https://wa.me/919717139396">Talk to us on WhatsApp</a></div>
      <div><h2 className="brand-footer-heading">Explore</h2><ul className="mt-4 space-y-3 text-sm"><li><Link href="/lubricants">Lubricants</Link></li><li><Link href="/batteries">Batteries</Link></li><li><Link href="/tyres">Tyres</Link></li><li><Link href="/shop">All products</Link></li><li><Link href="/finder">Vehicle finder</Link></li></ul></div>
      <div><h2 className="brand-footer-heading">Oltimo</h2><ul className="mt-4 space-y-3 text-sm"><li><Link href="/about">Our story</Link></li><li><Link href="/services">Services</Link></li><li><Link href="/contact">Contact</Link></li><li><Link href="/learn/viscosity">Oil grades guide</Link></li></ul></div>
      <div><h2 className="brand-footer-heading">Find us</h2><address className="mt-4 space-y-4 text-sm not-italic leading-6"><p>SCO-37, Sector 12A, Gurugram 122001, Haryana</p><p>39th Milestone, NH8, Narsinghpur, Gurugram 122004</p><p><a href="tel:+919717139396">+91 97171 39396</a></p></address></div>
    </div>
    <div className="brand-footer-bottom"><div className="brand-container flex flex-wrap justify-between gap-3 py-5 text-xs"><span>© 2026 Oltimo Lubes &amp; Chemicals Pvt. Ltd.</span><span>Gurugram, Haryana</span></div></div>
  </footer>;
}
