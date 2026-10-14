import { whyChooseUs } from "@/lib/data";

export default function WhyUs() {
  return (
    <section id="why-us" className="py-16 bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-3">Why Choose Oltimo</h2>
          <p className="text-lg text-gray-600">
            What makes us the preferred choice for lubrication solutions
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {whyChooseUs.map((item) => (
            <div
              key={item.title}
              className="bg-white p-6 rounded-2xl border border-gray-200 hover:shadow-lg hover:border-amber-200 transition"
            >
              <h3 className="font-bold text-lg text-gray-900 mb-2">{item.title}</h3>
              <p className="text-sm text-gray-600 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
