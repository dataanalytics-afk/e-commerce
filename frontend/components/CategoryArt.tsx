/**
 * Small animated emblem per category. The motion itself is in globals.css
 * (.cat-card:hover …): tyre spins, oil sloshes, battery cells charge.
 */
import { useId } from "react";

export default function CategoryArt({ slug }: { slug: string }) {
  const clipId = `can-${useId().replace(/:/g, "")}`;
  const kind = /tyre|tire|wheel/i.test(slug) ? "tyre" : /batt/i.test(slug) ? "battery" : "oil";

  return (
    <span className="motion-art flex h-16 w-16 items-center justify-center rounded-2xl bg-gray-950/85 shadow-lg ring-1 ring-white/10 backdrop-blur">
      {kind === "tyre" && (
        <svg viewBox="0 0 48 48" className="h-11 w-11" aria-hidden focusable="false">
          <g className="art-spin" style={{ transformOrigin: "24px 24px" }}>
            <circle cx="24" cy="24" r="21" fill="#111827" stroke="#374151" strokeWidth="2" />
            {Array.from({ length: 12 }, (_, i) => (
              <rect key={i} x="22.5" y="2" width="3" height="6" rx="1" fill="#4b5563" transform={`rotate(${i * 30} 24 24)`} />
            ))}
            <circle cx="24" cy="24" r="11" fill="#9ca3af" />
            {[0, 72, 144, 216, 288].map((d) => (
              <rect key={d} x="23" y="14" width="2" height="9" rx="1" fill="#4b5563" transform={`rotate(${d} 24 24)`} />
            ))}
            <circle cx="24" cy="24" r="3" fill="#f59e0b" />
          </g>
        </svg>
      )}

      {kind === "oil" && (
        <svg viewBox="0 0 48 48" className="h-11 w-11" aria-hidden focusable="false">
          <defs>
            <clipPath id={clipId}>
              <rect x="11" y="13" width="26" height="29" rx="4" />
            </clipPath>
          </defs>
          <rect x="18" y="6" width="12" height="7" rx="2" fill="#9ca3af" />
          <rect x="11" y="13" width="26" height="29" rx="4" fill="#1f2937" stroke="#4b5563" strokeWidth="1.5" />
          <g clipPath={`url(#${clipId})`}>
            <g className="art-slosh" style={{ transformOrigin: "24px 30px" }}>
              <path d="M2 26 Q12 22 24 26 T46 26 V46 H2Z" fill="#f59e0b" />
              <path d="M2 26 Q12 22 24 26 T46 26" fill="none" stroke="#fde68a" strokeWidth="1.5" />
            </g>
          </g>
          <circle cx="19" cy="34" r="1.6" fill="#fde68a" opacity="0.8" />
        </svg>
      )}

      {kind === "battery" && (
        <svg viewBox="0 0 48 48" className="h-11 w-11" aria-hidden focusable="false">
          <rect x="13" y="6" width="6" height="4" rx="1" fill="#9ca3af" />
          <rect x="29" y="6" width="6" height="4" rx="1" fill="#9ca3af" />
          <rect x="6" y="10" width="36" height="30" rx="4" fill="#1f2937" stroke="#4b5563" strokeWidth="1.5" />
          <g>
            {[0, 1, 2, 3].map((i) => (
              <rect key={i} className="art-cell" x={10 + i * 8} y="16" width="6" height="19" rx="1.5" fill={i === 3 ? "#22c55e" : "#f59e0b"} />
            ))}
          </g>
        </svg>
      )}
    </span>
  );
}
