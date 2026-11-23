"use client";

import { useEffect, useRef } from "react";
import { useReducedMotion } from "@/lib/motion";

/**
 * Page-level motion for the home page:
 *  - an amber "oil line" on the right edge that fills as you scroll
 *    (one transform per animation frame, only while scrolling)
 *  - reveals [data-reveal] elements once as they enter the viewport
 * Content is never hidden unless this script runs (the .js-motion class).
 */
export default function MotionLayer() {
  const fill = useRef<HTMLDivElement>(null);
  const drop = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const root = document.documentElement;
    root.classList.add("js-motion");

    const targets = document.querySelectorAll<HTMLElement>("[data-reveal]");
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add("is-in");
            io.unobserve(e.target);
          }
        }
      },
      { threshold: 0.15, rootMargin: "0px 0px -40px 0px" },
    );
    targets.forEach((t) => io.observe(t));

    let raf = 0;
    const update = () => {
      raf = 0;
      const max = root.scrollHeight - window.innerHeight;
      const p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      if (fill.current) fill.current.style.transform = `scaleY(${p})`;
      if (drop.current) drop.current.style.transform = `translateY(${p * (window.innerHeight - 140)}px)`;
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
      root.classList.remove("js-motion");
    };
  }, []);

  if (reduced) return null;

  return (
    <div aria-hidden className="pointer-events-none fixed right-3 top-24 bottom-10 z-40 hidden w-1.5 xl:block">
      <div className="absolute inset-0 rounded-full bg-gray-900/10" />
      <div ref={fill} className="oil-flow-fill absolute inset-0 rounded-full bg-gradient-to-b from-amber-300 via-amber-500 to-amber-700" />
      <div ref={drop} className="absolute -left-1 top-0 h-3.5 w-3.5 will-change-transform">
        <svg viewBox="0 0 14 18" className="h-full w-full drop-shadow">
          <path d="M7 0 C4 5 1 8 1 11.5 a6 6 0 0 0 12 0 C13 8 10 5 7 0Z" fill="#d97706" />
        </svg>
      </div>
    </div>
  );
}
