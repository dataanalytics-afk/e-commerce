export default function Stats() {
  const items = [
    { value: "7+", label: "Years of excellence" },
    { value: "100+", label: "Expert workforce" },
    { value: "ISO", label: "Certified plant" },
    { value: "100%", label: "Quality inspected" },
  ];

  return (
    <section className="relative -mt-6 z-10">
      <div className="max-w-5xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 bg-white rounded-2xl border border-gray-100 shadow-xl shadow-black/5 p-5 md:p-7">
          {items.map((s) => (
            <div key={s.label} className="text-center px-2">
              <div className="text-2xl md:text-3xl font-bold text-amber-600 tracking-tight">
                {s.value}
              </div>
              <div className="text-xs md:text-sm text-gray-500 mt-1 leading-snug">
                {s.label}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}