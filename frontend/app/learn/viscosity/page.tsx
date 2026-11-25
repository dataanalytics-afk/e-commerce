import type { Metadata } from "next";
import Link from "next/link";
import SiteShell, { PageBanner } from "@/components/SiteShell";
import ViscosityLab from "@/components/ViscosityLab";

export const metadata: Metadata = {
  title: "What does 5W-30 mean? Engine oil grades explained | Oltimo",
  description: "An interactive guide to SAE engine oil grades: what the W number and the second number mean, and how to choose.",
  alternates: { canonical: "/learn/viscosity" },
};

const FAQ = [
  {
    q: "What does the “W” stand for?",
    a: "Winter. The number before the W rates how the oil behaves when cold — how low it can still be pumped and crank the engine. A smaller number means easier cold starts.",
  },
  {
    q: "What is the second number?",
    a: "How thick the oil is at 100 °C, roughly engine running temperature. A 40 stays thicker when hot than a 30, giving a stronger film in high-load or worn engines.",
  },
  {
    q: "Can I use a thicker oil than my manual says?",
    a: "Stick to the grades your manual lists. Modern engines with tight tolerances are designed around a specific viscosity; a much thicker oil can slow lubrication at start-up.",
  },
  {
    q: "Does a lower W number mean thinner oil when the engine is hot?",
    a: "No. 0W-30 and 10W-30 have the same thickness band at 100 °C — the 0W simply flows better when cold.",
  },
];

export default function ViscosityPage() {
  return (
    <SiteShell>
      <PageBanner
        eyebrow="Learn"
        title="What does 5W-30 actually mean?"
        intro="Two numbers, two temperatures. Pick a grade, slide the temperature, and watch how the oil behaves."
      />
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 md:py-16 lg:px-8">
        <ViscosityLab />
        <p className="mt-3 text-xs text-gray-500">
          Grade limits follow the SAE J300 standard. The flow animation is an illustration, not a lab measurement.
        </p>
      </section>

      <section className="mx-auto max-w-4xl px-4 pb-16 sm:px-6 lg:px-8">
        <h2 className="mb-6 text-2xl font-bold tracking-tight">Common questions</h2>
        <div className="divide-y divide-gray-200 rounded-2xl border border-gray-200 bg-white">
          {FAQ.map((f) => (
            <details key={f.q} className="group p-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-gray-900">
                {f.q}
                <span aria-hidden className="text-gray-400 transition-transform duration-200 group-open:rotate-45">+</span>
              </summary>
              <p className="mt-3 leading-relaxed text-gray-600">{f.a}</p>
            </details>
          ))}
        </div>
        <div className="mt-10 flex flex-wrap items-center gap-4">
          <Link href="/finder" className="btn-primary px-6 py-3 text-sm">Find the right oil for my vehicle</Link>
          <Link href="/shop" className="text-sm font-semibold text-gray-700 hover:text-gray-900">Browse all oils →</Link>
        </div>
      </section>
    </SiteShell>
  );
}
