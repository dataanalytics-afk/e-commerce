import Image from "next/image";

/** Brand panel shown beside the login and signup forms on large screens. */
export default function AuthAside() {
  return (
    <aside className="o-hero-glow relative hidden overflow-hidden text-white lg:flex lg:flex-col lg:justify-between lg:p-14">
      <div aria-hidden className="o-grid-lines absolute inset-0" />
      <div className="relative">
        <p className="section-label !text-[#ffb36e]">Oltimo account</p>
        <h2 className="max-w-md text-4xl font-extrabold leading-tight">Faster reorders, order tracking and saved addresses.</h2>
        <ul className="mt-8 grid gap-3 text-[#d6cfc6]">
          {["Track every order in one place", "Save delivery addresses", "Quick reorder of your favourite oils"].map((t) => (
            <li key={t} className="flex items-center gap-3"><span aria-hidden className="grid h-6 w-6 place-items-center rounded-full bg-[#f88828] text-xs font-bold text-[#161616]">✓</span>{t}</li>
          ))}
        </ul>
      </div>
      <div className="relative mt-10 aspect-[4/3] max-w-md overflow-hidden rounded-[24px] border border-white/10">
        <Image src="/oltimo/greases.webp" alt="" fill sizes="450px" className="object-cover" />
      </div>
    </aside>
  );
}
