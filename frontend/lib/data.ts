export const DEFAULT_CATEGORIES = [
  {
    slug: "lubricants",
    title: "Lubricants",
    description:
      "Premium engine oils, hydraulic oils, gear oils and specialty lubricants from Oltimo for maximum protection.",
    image:
      "https://oltimo.co.in/wp-content/uploads/2026/07/WhatsApp-Image-2026-07-05-at-10.53.48-PM-1.jpeg",
    badge: "Most Popular",
  },
  {
    slug: "tyres",
    title: "Tyres",
    description:
      "High-performance tyres engineered for durability, safety and superior grip on every road condition.",
    image: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=900&q=80",
    badge: "Performance",
  },
  {
    slug: "batteries",
    title: "Batteries",
    description:
      "Long-lasting automotive and industrial batteries built for reliability and powerful starting performance.",
    image: "https://images.unsplash.com/photo-1607860108855-64acf2078ed9?w=900&q=80",
    badge: "Reliable",
  },
] as const;

export const heroSlides = [
  {
    id: "lubricants",
    title: "Premium Oils & Lubricants",
    subtitle: "Engineered for Superior Performance",
    description:
      "High-performance industrial & automotive lubricants that deliver maximum protection, reduced wear and longer equipment life.",
    image:
      "https://oltimo.co.in/wp-content/uploads/2026/07/WhatsApp-Image-2026-07-05-at-10.53.48-PM-1.jpeg",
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

/** @deprecated use DEFAULT_CATEGORIES */
export const categories = DEFAULT_CATEGORIES.map((c) => ({
  id: c.slug,
  title: c.title,
  description: c.description,
  image: c.image,
  badge: c.badge,
}));

export const realProducts = [
  {
    id: "automotive-lubricants",
    name: "Automotive Lubricants",
    image:
      "https://oltimo.co.in/wp-content/uploads/2026/07/WhatsApp-Image-2026-07-05-at-10.53.48-PM-1.jpeg",
    desc: "Advanced synthetic engine oils for superior wear protection, fuel efficiency and extended engine life.",
    category: "oils",
    price: 2499,
  },
  {
    id: "industrial-lubricants",
    name: "Industrial Lubricants",
    image:
      "https://oltimo.co.in/wp-content/uploads/2026/07/WhatsApp-Image-2026-07-05-at-10.53.48-PM.jpeg",
    desc: "High-performance hydraulic oils, gear oils and industrial fluids designed for heavy machinery.",
    category: "oils",
    price: 3899,
  },
  {
    id: "greases",
    name: "Greases",
    image:
      "https://oltimo.co.in/wp-content/uploads/2026/07/WhatsApp-Image-2026-07-05-at-10.53.48-PM-2.jpeg",
    desc: "Premium quality greases formulated for extreme pressure and high temperature applications.",
    category: "oils",
    price: 1299,
  },
  {
    id: "specialty-lubricants",
    name: "Specialty Lubricants",
    image:
      "https://oltimo.co.in/wp-content/uploads/2026/07/WhatsApp-Image-2026-07-06-at-8.47.06-PM.jpeg",
    desc: "Specialty formulations including cutting fluids, coolants and custom industrial solutions.",
    category: "oils",
    price: 4599,
  },
];

export const whyChooseUs = [
  {
    title: "High Performance",
    desc: "Formulations engineered for extreme operating conditions and maximum efficiency.",
  },
  {
    title: "Long Life Formula",
    desc: "Extended drain intervals and superior oxidation stability for longer service life.",
  },
  {
    title: "Corrosion Protection",
    desc: "Advanced additives that protect metal surfaces from rust and corrosion.",
  },
  {
    title: "Advanced Technology",
    desc: "Latest synthetic technology aligned with modern OEM requirements.",
  },
  {
    title: "OEM Quality",
    desc: "Products developed to meet and exceed original equipment manufacturer standards.",
  },
  {
    title: "Reliable Manufacturing",
    desc: "ISO certified plant with strict quality control at every stage.",
  },
];

export const certifications = [
  { title: "ARAI Certified", desc: "Certified for Automotive Coolants" },
  { title: "ASRTU Approved", desc: "Recognized by State Road Transport Undertakings" },
  { title: "ISO 9001", desc: "Quality Management System Certified" },
  { title: "ISO 14001", desc: "Environmental Management Certified" },
];

export const services = [
  {
    title: "White Labeling",
    desc: "Manufacture your own lubricant brand with our high-quality formulations and custom packaging.",
  },
  {
    title: "International Orders",
    desc: "Worldwide bulk lubricant exports with seamless logistics and strict quality assurance.",
  },
  {
    title: "Industrial Lubes",
    desc: "High-performance gear oils, hydraulic fluids and greases for heavy manufacturing equipment.",
  },
  {
    title: "Automotive Lubes",
    desc: "Advanced synthetic engine oils for superior wear protection and extended engine life.",
  },
];

export const aboutFeatures = [
  { title: "Advanced Innovation", desc: "Continuous R&D in synthetic formulations" },
  { title: "Custom Solutions", desc: "Tailored blending for your needs" },
  { title: "Rigid Quality", desc: "Strict testing for extreme conditions" },
  { title: "Eco-Responsibility", desc: "Cleaner formulations, longer life" },
];
