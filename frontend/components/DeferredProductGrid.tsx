"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";

const ProductGrid = dynamic(() => import("@/components/ProductGrid"), { ssr: false });

export default function DeferredProductGrid({ selectedSlug = null }: { selectedSlug?: string | null }) {
  const boundary = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = boundary.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setVisible(true);
        observer.disconnect();
      }
    }, { rootMargin: "0px 0px -100px 0px" });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return <div ref={boundary} className="min-h-80">
    {visible ? <ProductGrid selectedSlug={selectedSlug} /> :
      <div className="mx-auto max-w-7xl px-5 py-16 text-sm text-[var(--muted)]">Product catalogue loads as you scroll.</div>}
  </div>;
}
