import { services } from "@/lib/data";

/** What Oltimo offers beyond the catalogue (white labelling, exports, …) */
export default function Services() {
  return (
    <section id="services" className="bg-gray-950 py-16 text-white md:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-12 max-w-2xl">
          <p className="section-label !text-amber-400">Our services</p>
          <h2 className="mb-3 text-3xl font-extrabold tracking-tight md:text-4xl">Beyond the catalogue</h2>
          <p className="text-base text-gray-400 md:text-lg">
            From private-label manufacturing to bulk exports, we partner with businesses at every scale.
          </p>
        </div>

        <div className="grid gap-px overflow-hidden rounded-2xl border border-white/10 bg-white/10 sm:grid-cols-2 lg:grid-cols-4">
          {services.map((s, i) => (
            <div key={s.title} className="flex flex-col bg-gray-950 p-6 transition-colors hover:bg-gray-900">
              <span className="mb-6 font-mono text-sm text-amber-400">{String(i + 1).padStart(2, "0")}</span>
              <h3 className="mb-2 text-lg font-semibold">{s.title}</h3>
              <p className="text-sm leading-relaxed text-gray-400">{s.desc}</p>
            </div>
          ))}
        </div>

        <div className="mt-10 flex flex-wrap items-center gap-4">
          <a
            href="https://wa.me/919717139396"
            target="_blank"
            rel="noopener noreferrer"
            className="btn-primary px-6 py-3 text-sm shadow-lg shadow-amber-500/20"
          >
            Discuss a requirement
          </a>
          <a href="tel:+919717139396" className="text-sm font-medium text-gray-300 hover:text-white">
            or call +91 97171 39396
          </a>
        </div>
      </div>
    </section>
  );
}
