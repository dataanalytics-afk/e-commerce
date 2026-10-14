export default function CTA() {
  return (
    <section className="py-16 bg-gradient-to-r from-amber-500 to-orange-600">
      <div className="max-w-4xl mx-auto px-4 text-center text-white">
        <h2 className="text-3xl md:text-4xl font-bold mb-4">
          Need a Custom Lubrication Solution?
        </h2>
        <p className="text-lg text-white/90 mb-8">
          Connect with our technical team for custom blends, dealership enquiries,
          or bulk orders.
        </p>
        <div className="flex flex-wrap justify-center gap-4">
          <a
            href="https://wa.me/919717139396"
            target="_blank"
            rel="noopener noreferrer"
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
  );
}
