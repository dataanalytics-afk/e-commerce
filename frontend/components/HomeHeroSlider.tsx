import Image from "next/image";
import Link from "next/link";

const categories = [
  { name: "Lubricants", image: "/oltimo/automotive.webp", alt: "Oltimo automotive lubricant", href: "/lubricants", note: "Shop the catalogue" },
  { name: "Batteries", image: "/showcase/battery.webp", alt: "Illustrative automotive battery", href: "/batteries", note: "Enquire now" },
  { name: "Tyres", image: "/showcase/tyre.webp", alt: "Illustrative vehicle tyre", href: "/tyres", note: "Enquire now" },
] as const;

const stats = [
  ["ISO 9001", "Quality certified"],
  ["PAN India", "Supply network"],
  ["White label", "Manufacturing"],
] as const;

export default function HomeHeroSlider() {
  return <section aria-labelledby="home-title" className="o-hero-glow relative isolate overflow-hidden text-white">
    <div aria-hidden className="o-grid-lines absolute inset-0 -z-10" />
    <div className="brand-container grid items-center gap-10 py-12 sm:py-16 lg:grid-cols-[1.05fr_.95fr] lg:gap-6 lg:py-24">
      <div className="animate-[rise-in_.7s_var(--ease-out)_both]">
        <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[.16em] text-[#ffb36e]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#f88828]" /> Oltimo Lubes &amp; Chemicals
        </p>
        <h1 id="home-title" className="mt-6 text-[clamp(2.5rem,7vw,5.25rem)] font-extrabold leading-[1.02] tracking-[-0.04em]">
          For every journey.<br /><span className="bg-gradient-to-r from-[#ffb36e] to-[#f88828] bg-clip-text text-transparent">For every machine.</span>
        </h1>
        <p className="mt-6 max-w-xl text-base leading-7 text-[#d6cfc6] sm:text-lg sm:leading-8">
          Premium automotive &amp; industrial lubricants engineered in Gurugram — plus batteries and tyres on enquiry. One trusted place for your vehicles and machines.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link href="/shop" className="o-btn o-btn-primary">Shop products <span aria-hidden>→</span></Link>
          <Link href="/contact" className="o-btn o-btn-ghost text-white">Request a bulk quote</Link>
        </div>
        <dl className="mt-10 grid max-w-lg grid-cols-3 gap-4 border-t border-white/10 pt-6">
          {stats.map(([v, l]) => <div key={v}><dt className="sr-only">{l}</dt><dd className="text-lg font-extrabold sm:text-2xl">{v}</dd><dd className="mt-1 text-xs text-[#a9a199] sm:text-sm">{l}</dd></div>)}
        </dl>
      </div>

      <div className="relative animate-[rise-in_.9s_.1s_var(--ease-out)_both]">
        <div className="relative mx-auto w-full max-w-[320px] sm:max-w-[420px] lg:max-w-[460px]">
          <div aria-hidden className="absolute -inset-6 rounded-[40px] bg-[#f88828]/20 blur-3xl" />
          <div className="relative aspect-[4/5] overflow-hidden rounded-[28px] border border-white/10 shadow-[0_40px_80px_-30px_rgba(0,0,0,.8)]">
            <Image src="/oltimo/automotive-hero.webp" alt="Oltimo UTTO Plus tractor transmission oil" fill priority unoptimized sizes="(max-width: 1024px) 90vw, 460px" className="object-cover" />
            <div aria-hidden className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/50 to-transparent" />
          </div>
          <div className="absolute -bottom-5 left-4 rounded-2xl border border-white/10 bg-[#1c1c1c]/95 px-4 py-3 shadow-2xl sm:-left-6">
            <p className="text-[11px] font-bold uppercase tracking-[.14em] text-[#ffb36e]">Engineered in India</p>
            <p className="mt-0.5 text-sm font-semibold">Automotive · Industrial · Greases</p>
          </div>
        </div>
      </div>
    </div>

    <div className="brand-container pb-10 sm:pb-14">
      <div className="o-scroll-x -mx-4 gap-3 px-4 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-0">
        {categories.map((c) => <Link key={c.name} href={c.href} className="group relative flex w-[72%] shrink-0 items-center gap-4 overflow-hidden rounded-2xl border border-white/10 bg-white/[.04] p-3 pr-5 transition-colors duration-200 hover:border-[#f88828]/60 hover:bg-white/[.07] sm:w-auto">
          <span className="relative h-20 w-20 shrink-0 rounded-xl bg-white/[.06]"><Image src={c.image} alt={c.alt} fill sizes="80px" className="object-contain p-2 transition-transform duration-500 group-hover:scale-110" /></span>
          <span className="min-w-0"><span className="block text-lg font-bold">{c.name}</span><span className="text-xs text-[#ffb36e]">{c.note} →</span></span>
        </Link>)}
      </div>
    </div>
  </section>;
}
