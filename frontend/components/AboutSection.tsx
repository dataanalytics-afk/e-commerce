import Image from "next/image";
import { aboutFeatures } from "@/lib/data";

export default function AboutSection() {
  return (
    <section id="about" className="scroll-mt-20 py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid md:grid-cols-2 gap-12 items-center">
          <div>
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-5">
              Keeping Machinery Running{" "}
              <span className="text-amber-600">Smoother & Longer</span>
            </h2>
            <p className="text-gray-600 leading-relaxed mb-6">
              Oltimo Lubes & Chemicals Pvt. Ltd. is dedicated to delivering
              high-performance lubrication and chemical solutions. Built on
              quality, innovation and customer satisfaction, our product ranges
              are engineered for modern industrial & automotive needs.
            </p>
            <div className="grid grid-cols-2 gap-4">
              {aboutFeatures.map((item) => (
                <div
                  key={item.title}
                  className="bg-gray-50 p-4 rounded-xl border border-gray-100"
                >
                  <div className="font-semibold text-gray-900 mb-1">{item.title}</div>
                  <div className="text-sm text-gray-500">{item.desc}</div>
                </div>
              ))}
            </div>
          </div>
          <div className="relative h-80 md:h-[420px] rounded-2xl overflow-hidden shadow-xl">
            <Image
              src="https://oltimo.co.in/wp-content/uploads/2026/07/WhatsApp-Image-2026-07-07-at-11.36.30-PM.jpeg"
              alt="Oltimo Industry Support"
              fill
              className="object-cover"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
