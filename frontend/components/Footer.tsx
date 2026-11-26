import Image from "next/image";
import Link from "next/link";

const columns = [
  { title: "Shop", links: [["Lubricants", "/lubricants"], ["Batteries", "/batteries"], ["Tyres", "/tyres"], ["All products", "/shop"], ["Vehicle finder", "/finder"]] },
  { title: "Company", links: [["Our story", "/about"], ["Services", "/services"], ["Oil grades guide", "/learn/viscosity"], ["Contact", "/contact"]] },
  { title: "Account", links: [["Sign in", "/login"], ["Create account", "/signup"], ["Cart & checkout", "/checkout"], ["My orders", "/dashboard/customer"]] },
] as const;

const perks = [
  ["Genuine products", "Direct from the Oltimo plant"],
  ["PAN India supply", "Bulk & dealer orders welcome"],
  ["Expert support", "Talk to our team on WhatsApp"],
  ["ISO certified", "ISO 9001 · ISO 14001"],
] as const;

export default function Footer() {
  return <footer className="brand-footer">
    <div className="border-b border-[#2a2a2a]">
      <div className="brand-container grid grid-cols-2 gap-x-4 gap-y-6 py-8 lg:grid-cols-4">
        {perks.map(([t, d]) => <div key={t} className="flex items-start gap-3">
          <span aria-hidden className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#f88828]/15 text-[#ffb36e]">★</span>
          <div><p className="text-sm font-bold text-white">{t}</p><p className="mt-0.5 text-xs leading-5">{d}</p></div>
        </div>)}
      </div>
    </div>

    <div className="brand-container grid gap-10 py-14 lg:grid-cols-[1.4fr_2fr]">
      <div>
        <Link href="/" aria-label="Oltimo home" className="inline-flex rounded-xl bg-[#fff] px-3 py-2"><Image src="/brand/oltimo-logo-original.jpg" alt="" width={887} height={207} sizes="170px" className="h-auto w-[170px]" /></Link>
        <p className="mt-6 max-w-sm text-sm leading-7">Lubricants and chemical solutions engineered in Gurugram — for every journey and every machine.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <a href="https://wa.me/919717139396" className="o-btn o-btn-primary o-btn-sm">WhatsApp us</a>
          <a href="tel:+919717139396" className="o-btn o-btn-sm border border-[#3a3a3a] text-white hover:!text-white hover:bg-white/10">+91 97171 39396</a>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
        {columns.map((c) => <div key={c.title}>
          <h2 className="brand-footer-heading">{c.title}</h2>
          <ul className="mt-4 space-y-1 text-sm">{c.links.map(([label, href]) => <li key={href}><Link href={href} className="inline-flex min-h-9 items-center">{label}</Link></li>)}</ul>
        </div>)}
        <div className="col-span-2 sm:col-span-3">
          <h2 className="brand-footer-heading">Find us</h2>
          <address className="mt-4 grid gap-4 text-sm not-italic leading-6 sm:grid-cols-2">
            <p><span className="block font-semibold text-white">Corporate office</span>SCO-37, Sector 12A, HUDA Market, Gurugram 122001, Haryana</p>
            <p><span className="block font-semibold text-white">Manufacturing plant</span>39th Milestone, NH8, Narsinghpur, Gurugram 122004, Haryana</p>
          </address>
        </div>
      </div>
    </div>

    <div className="brand-footer-bottom">
      <div className="brand-container flex flex-wrap items-center justify-between gap-3 py-6 text-xs">
        <span>© 2026 Oltimo Lubes &amp; Chemicals Pvt. Ltd. All rights reserved.</span>
        <span>Made with care in Gurugram, India</span>
      </div>
    </div>
  </footer>;
}
