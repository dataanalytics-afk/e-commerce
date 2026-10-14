import { certifications } from "@/lib/data";

export default function Certifications() {
  return (
    <section className="py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-3">
            Industry Certifications & Approvals
          </h2>
          <p className="text-lg text-gray-600">
            Recognized by leading automotive testing and transport organizations
          </p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {certifications.map((item) => (
            <div
              key={item.title}
              className="bg-gray-50 border border-gray-200 rounded-2xl p-6 text-center hover:shadow-md transition"
            >
              <div className="text-amber-600 font-bold text-lg mb-2">{item.title}</div>
              <p className="text-sm text-gray-600">{item.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
