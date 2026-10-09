// app/page.tsx
"use client";

import { useState, useEffect } from "react";
import Image from "next/image";

const heroSlides = [
  {
    id: "oils",
    title: "Premium Oils & Lubricants",
    subtitle: "Engineered for Superior Performance",
    description:
      "High-performance industrial & automotive lubricants that deliver maximum protection, reduced wear and longer equipment life.",
    image: "https://oltimo.co.in/wp-content/uploads/2026/07/WhatsApp-Image-2026-07-05-at-10.53.48-PM-1.jpeg",
    badge: "Most Popular",
  },
  {
    id: "tyres",
    title: "Premium Tyres",
    subtitle: "Built for Every Road",
    description:
      "Durable, high-grip tyres designed for safety, performance and long service life across passenger and commercial vehicles.",
    image: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=1400&q=80",
    badge: "Performance",
  },
  {
    id: "batteries",
    title: "Reliable Batteries",
    subtitle: "Power You Can Trust",
    description:
      "Long-lasting automotive and industrial batteries engineered for powerful starting and dependable performance in all conditions.",
    image: "https://images.unsplash.com/photo-1607860108855-64acf2078ed9?w=1400&q=80",
    badge: "Reliable",
  },
];

const categories = [
  {
    id: "tyres",
    title: "Tyres",
    description:
      "High-performance tyres engineered for durability, safety and superior grip on every road condition.",
    image: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=900&q=80",
    badge: "Performance",
  },
  {
    id: "oils",
    title: "Oils & Lubricants",
    description:
      "Premium engine oils, hydraulic oils, gear oils and specialty lubricants from Oltimo for maximum protection.",
    image: "https://oltimo.co.in/wp-content/uploads/2026/07/WhatsApp-Image-2026-07-05-at-10.53.48-PM-1.jpeg",
    badge: "Most Popular",
  },
  {
    id: "batteries",
    title: "Batteries",
    description:
      "Long-lasting automotive and industrial batteries built for reliability and powerful starting performance.",
    image: "https://images.unsplash.com/photo-1607860108855-64acf2078ed9?w=900&q=80",
    badge: "Reliable",
  },
];

const realProducts = [
  {
    name: "Automotive Lubricants",
    image: "https://oltimo.co.in/wp-content/uploads/2026/07/WhatsApp-Image-2026-07-05-at-10.53.48-PM-1.jpeg",
    desc: "Advanced synthetic engine oils for superior wear protection, fuel efficiency and extended engine life.",
  },
  {
    name: "Industrial Lubricants",
    image: "https://oltimo.co.in/wp-content/uploads/2026/07/WhatsApp-Image-2026-07-05-at-10.53.48-PM.jpeg",
    desc: "High-performance hydraulic oils, gear oils and industrial fluids designed for heavy machinery.",
  },
  {
    name: "Greases",
    image: "https://oltimo.co.in/wp-content/uploads/2026/07/WhatsApp-Image-2026-07-05-at-10.53.48-PM-2.jpeg",
    desc: "Premium quality greases formulated for extreme pressure and high temperature applications.",
  },
  {
    name: "Specialty Lubricants",
    image: "https://oltimo.co.in/wp-content/uploads/2026/07/WhatsApp-Image-2026-07-06-at-8.47.06-PM.jpeg",
    desc: "Specialty formulations including cutting fluids, coolants and custom industrial solutions.",
  },
];

export default function Page() {
  const [selected, setSelected] = useState<string | null>(null);
  const [heroIndex, setHeroIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setHeroIndex((prev) => (prev + 1) % heroSlides.length);
    }, 4500);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-white text-gray-900">
      {/* Top Bar */}
      <div className="bg-gray-900 text-white text-xs py-2">
        <div className="max-w-7xl mx-auto px-4 flex flex-wrap justify-between items-center gap-2">
          <div className="flex items-center gap-4">
            <span>PAN India Delivery</span>
            <span className="hidden sm:inline">|</span>
            <span className="hidden sm:inline">Automotive & Industrial Lubricants</span>
          </div>
          <div className="flex items-center gap-4">
            <a href="tel:+919717139396" className="hover:text-amber-400 transition">
              Call Now: +91 97171 39396
            </a>
          </div>
        </div>
      </div>

      {/* Header */}
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 md:h-18">
            <div className="relative w-28 h-10">
              <Image
                src="https://oltimo.co.in/wp-content/uploads/2026/02/Oltimo-Logo_page-0001.jpg"
                alt="Oltimo Logo"
                fill
                className="object-contain object-left"
                priority
              />
            </div>

            <nav className="hidden lg:flex items-center gap-7 text-sm font-medium text-gray-600">
              <a href="#home" className="hover:text-amber-600 transition">Home</a>
              <a href="#products" className="hover:text-amber-600 transition">Products</a>
              <a href="#about" className="hover:text-amber-600 transition">About Us</a>
              <a href="#services" className="hover:text-amber-600 transition">Services</a>
              <a href="#why-us" className="hover:text-amber-600 transition">Why Us</a>
              <a href="#contact" className="hover:text-amber-600 transition">Contact</a>
              <button className="ml-2 px-5 py-2.5 rounded-full bg-amber-500 hover:bg-amber-600 text-white font-semibold text-sm transition shadow-md">
                Get Quote
              </button>
            </nav>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section id="home" className="relative h-[520px] md:h-[600px] overflow-hidden">
        {heroSlides.map((slide, index) => (
          <div
            key={slide.id}
            className={`absolute inset-0 transition-opacity duration-1000 ${
              index === heroIndex ? "opacity-100 z-10" : "opacity-0 z-0"
            }`}
          >
            <Image
              src={slide.image}
              alt={slide.title}
              fill
              className="object-cover"
              priority={index === 0}
              sizes="100vw"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/60 to-black/30" />
            <div className="absolute inset-0 flex items-center">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
                <div className="max-w-2xl text-white">
                  <span className="inline-block px-3 py-1 mb-4 text-xs font-semibold tracking-wider uppercase bg-amber-500 rounded-full">
                    {slide.badge}
                  </span>
                  <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold mb-3 leading-tight">
                    {slide.title}
                  </h2>
                  <p className="text-xl text-amber-300 font-medium mb-4">{slide.subtitle}</p>
                  <p className="text-lg text-white/90 mb-8 leading-relaxed max-w-xl">
                    {slide.description}
                  </p>
                  <div className="flex flex-wrap gap-4">
                    <button
                      onClick={() => setSelected(slide.id)}
                      className="px-7 py-3.5 bg-amber-500 hover:bg-amber-600 text-white font-semibold rounded-full transition shadow-lg"
                    >
                      Select to Purchase
                    </button>
                    <a
                      href="#products"
                      className="px-7 py-3.5 bg-white/10 hover:bg-white/20 text-white font-semibold rounded-full border border-white/30 transition"
                    >
                      View Products
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}

        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-20 flex gap-2">
          {heroSlides.map((_, index) => (
            <button
              key={index}
              onClick={() => setHeroIndex(index)}
              className={`h-2.5 rounded-full transition-all ${
                index === heroIndex ? "bg-amber-400 w-8" : "bg-white/50 w-2.5 hover:bg-white/80"
              }`}
            />
          ))}
        </div>
      </section>

      {/* Stats */}
      <section className="bg-gray-50 border-y border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
            <div>
              <div className="text-3xl font-bold text-amber-600">7+</div>
              <div className="text-sm text-gray-600 mt-1">Years of Excellence</div>
            </div>
            <div>
              <div className="text-3xl font-bold text-amber-600">100+</div>
              <div className="text-sm text-gray-600 mt-1">Expert Workforce</div>
            </div>
            <div>
              <div className="text-3xl font-bold text-amber-600">ISO</div>
              <div className="text-sm text-gray-600 mt-1">Certified Plant</div>
            </div>
            <div>
              <div className="text-3xl font-bold text-amber-600">100%</div>
              <div className="text-sm text-gray-600 mt-1">Quality Inspected</div>
            </div>
          </div>
        </div>
      </section>

      {/* Offer Letter Selection */}
      <section id="products" className="py-16 md:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-3">
              Select Category to Purchase
            </h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              Choose the product category to purchase from Oltimo Lubricants, Gurgaon.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {categories.map((category) => {
              const isSelected = selected === category.id;
              return (
                <div
                  key={category.id}
                  onClick={() => setSelected(category.id)}
                  className={`group relative cursor-pointer rounded-2xl overflow-hidden bg-white border transition-all duration-300 ${
                    isSelected
                      ? "border-amber-500 shadow-xl shadow-amber-100 ring-2 ring-amber-500 ring-offset-2"
                      : "border-gray-200 hover:border-amber-300 hover:shadow-xl"
                  }`}
                >
                  <div className="relative h-56 overflow-hidden">
                    <Image
                      src={category.image}
                      alt={category.title}
                      fill
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                      sizes="(max-width: 768px) 100vw, 33vw"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
                    <div className="absolute top-4 left-4">
                      <span className="px-3 py-1 rounded-full text-xs font-semibold bg-white/90 text-gray-800 shadow-sm">
                        {category.badge}
                      </span>
                    </div>
                    {isSelected && (
                      <div className="absolute top-4 right-4 w-8 h-8 rounded-full bg-amber-500 flex items-center justify-center shadow-lg">
                        <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                        </svg>
                      </div>
                    )}
                  </div>
                  <div className="p-6">
                    <h3 className="text-xl font-bold text-gray-900 mb-2 group-hover:text-amber-600 transition">
                      {category.title}
                    </h3>
                    <p className="text-sm text-gray-600 leading-relaxed mb-5">{category.description}</p>
                    <button
                      className={`w-full py-2.5 rounded-xl font-semibold text-sm transition-all ${
                        isSelected
                          ? "bg-amber-500 text-white"
                          : "bg-gray-100 text-gray-700 group-hover:bg-amber-500 group-hover:text-white"
                      }`}
                    >
                      {isSelected ? "Selected ✓" : "Select Category"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-12 text-center">
            {selected ? (
              <div className="inline-flex flex-col sm:flex-row items-center gap-4">
                <div className="px-5 py-2.5 rounded-full bg-amber-50 border border-amber-200 text-sm text-amber-800">
                  Selected: <span className="font-semibold">{categories.find((c) => c.id === selected)?.title}</span>
                </div>
              </div>
            ) : (
              <p className="text-gray-400 text-sm">Select a category above to continue</p>
            )}
          </div>
        </div>
      </section>

      {/* Real Products */}
      <section className="py-16 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-3">
              Our Premium Product Range
            </h2>
            <p className="text-lg text-gray-600">
              Real products manufactured by Oltimo Lubes & Chemicals Pvt. Ltd.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {realProducts.map((product) => (
              <div
                key={product.name}
                className="bg-white rounded-2xl overflow-hidden border border-gray-200 hover:shadow-xl transition group"
              >
                <div className="relative h-64 overflow-hidden bg-gray-50">
                  <Image
                    src={product.image}
                    alt={product.name}
                    fill
                    className="object-contain p-4 transition-transform duration-500 group-hover:scale-105"
                    sizes="(max-width: 768px) 100vw, 25vw"
                  />
                </div>
                <div className="p-5">
                  <h3 className="font-bold text-lg text-gray-900 mb-2">{product.name}</h3>
                  <p className="text-sm text-gray-600 leading-relaxed">{product.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* About */}
      <section id="about" className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-5">
                Keeping Machinery Running{" "}
                <span className="text-amber-600">Smoother & Longer</span>
              </h2>
              <p className="text-gray-600 leading-relaxed mb-6">
                Oltimo Lubes & Chemicals Pvt. Ltd. is dedicated to delivering high-performance lubrication and chemical solutions. Built on quality, innovation and customer satisfaction, our product ranges are engineered for modern industrial & automotive needs.
              </p>
              <div className="grid grid-cols-2 gap-4">
                {[
                  { title: "Advanced Innovation", desc: "Continuous R&D in synthetic formulations" },
                  { title: "Custom Solutions", desc: "Tailored blending for your needs" },
                  { title: "Rigid Quality", desc: "Strict testing for extreme conditions" },
                  { title: "Eco-Responsibility", desc: "Cleaner formulations, longer life" },
                ].map((item) => (
                  <div key={item.title} className="bg-gray-50 p-4 rounded-xl border border-gray-100">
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

      {/* Why Choose Us */}
      <section id="why-us" className="py-16 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-3">Why Choose Oltimo</h2>
            <p className="text-lg text-gray-600">What makes us the preferred choice for lubrication solutions</p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              { title: "High Performance", desc: "Formulations engineered for extreme operating conditions and maximum efficiency." },
              { title: "Long Life Formula", desc: "Extended drain intervals and superior oxidation stability for longer service life." },
              { title: "Corrosion Protection", desc: "Advanced additives that protect metal surfaces from rust and corrosion." },
              { title: "Advanced Technology", desc: "Latest synthetic technology aligned with modern OEM requirements." },
              { title: "OEM Quality", desc: "Products developed to meet and exceed original equipment manufacturer standards." },
              { title: "Reliable Manufacturing", desc: "ISO certified plant with strict quality control at every stage." },
            ].map((item) => (
              <div key={item.title} className="bg-white p-6 rounded-2xl border border-gray-200 hover:shadow-lg hover:border-amber-200 transition">
                <h3 className="font-bold text-lg text-gray-900 mb-2">{item.title}</h3>
                <p className="text-sm text-gray-600 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Certifications */}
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
            {[
              { title: "ARAI Certified", desc: "Certified for Automotive Coolants" },
              { title: "ASRTU Approved", desc: "Recognized by State Road Transport Undertakings" },
              { title: "ISO 9001", desc: "Quality Management System Certified" },
              { title: "ISO 14001", desc: "Environmental Management Certified" },
            ].map((item) => (
              <div key={item.title} className="bg-gray-50 border border-gray-200 rounded-2xl p-6 text-center hover:shadow-md transition">
                <div className="text-amber-600 font-bold text-lg mb-2">{item.title}</div>
                <p className="text-sm text-gray-600">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Services */}
      <section id="services" className="py-16 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-3">Our Services</h2>
            <p className="text-lg text-gray-600">Comprehensive lubrication solutions for every need</p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { title: "White Labeling", desc: "Manufacture your own lubricant brand with our high-quality formulations and custom packaging." },
              { title: "International Orders", desc: "Worldwide bulk lubricant exports with seamless logistics and strict quality assurance." },
              { title: "Industrial Lubes", desc: "High-performance gear oils, hydraulic fluids and greases for heavy manufacturing equipment." },
              { title: "Automotive Lubes", desc: "Advanced synthetic engine oils for superior wear protection and extended engine life." },
            ].map((service) => (
              <div key={service.title} className="bg-white border border-gray-200 rounded-2xl p-6 hover:shadow-lg hover:border-amber-200 transition">
                <h3 className="font-bold text-lg text-gray-900 mb-2">{service.title}</h3>
                <p className="text-sm text-gray-600 leading-relaxed">{service.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-16 bg-gradient-to-r from-amber-500 to-orange-600">
        <div className="max-w-4xl mx-auto px-4 text-center text-white">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">
            Need a Custom Lubrication Solution?
          </h2>
          <p className="text-lg text-white/90 mb-8">
            Connect with our technical team for custom blends, dealership enquiries, or bulk orders.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <a
              href="https://wa.me/919717139396"
              target="_blank"
              className="px-8 py-3.5 bg-white text-amber-600 font-bold rounded-full hover:bg-gray-100 transition shadow-lg"
            >
              Request a Quote
            </a>
            <a
              href="tel:+919717139396"
              className="px-8 py-3.5 bg-white/10 border border-white/40 text-white font-bold rounded-full hover:bg-white/20 transition"
            >
              Call +91 97171 39396
            </a>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer id="contact" className="bg-gray-900 text-gray-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
            <div>
              <div className="relative w-32 h-10 mb-4">
                <Image
                  src="https://oltimo.co.in/wp-content/uploads/2026/02/Oltimo-Logo_page-0001.jpg"
                  alt="Oltimo Logo"
                  fill
                  className="object-contain object-left brightness-0 invert"
                />
              </div>
              <p className="text-sm text-gray-400 leading-relaxed">
                Premium Industrial & Automotive Lubricants engineered for superior performance and longer equipment life.
              </p>
            </div>

            <div>
              <h4 className="font-semibold text-white mb-4">Quick Links</h4>
              <ul className="space-y-2.5 text-sm">
                <li><a href="#home" className="hover:text-amber-400 transition">Home</a></li>
                <li><a href="#products" className="hover:text-amber-400 transition">Products</a></li>
                <li><a href="#about" className="hover:text-amber-400 transition">About Us</a></li>
                <li><a href="#services" className="hover:text-amber-400 transition">Services</a></li>
              </ul>
            </div>

            <div>
              <h4 className="font-semibold text-white mb-4">Corporate Office</h4>
              <p className="text-sm text-gray-400 leading-relaxed">
                SCO – 37, Sec 12A, Ground Floor,<br />
                HUDA Market, Old Delhi Gurgaon Road,<br />
                Gurgaon – 122001, Haryana
              </p>
            </div>

            <div>
              <h4 className="font-semibold text-white mb-4">Plant / Factory</h4>
              <p className="text-sm text-gray-400 leading-relaxed mb-4">
                39th Milestone, NH8, Gurugram,<br />
                Opp. Bestech Cyber Park,<br />
                Narsinghpur – 122004, Haryana
              </p>
              <p className="text-sm">
                <span className="text-white font-medium">Phone:</span>{" "}
                <a href="tel:+919717139396" className="hover:text-amber-400">+91 97171 39396</a>
              </p>
            </div>
          </div>

          <div className="mt-12 pt-6 border-t border-gray-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-gray-500">
            <p>© 2026 Oltimo Lubes & Chemicals Pvt. Ltd. All rights reserved.</p>
            <div className="flex gap-6">
              <a href="#" className="hover:text-gray-300 transition">Privacy Policy</a>
              <a href="#" className="hover:text-gray-300 transition">Terms of Service</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}