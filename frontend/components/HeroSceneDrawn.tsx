"use client";

/**
 * The hero's "workshop" scene, drawn in SVG and played once on load:
 * a tyre rolls in and lays a tread track, an oil drop falls and splashes,
 * and a battery charges cell by cell. Decorative (aria-hidden); with
 * reduced motion it simply shows the final frame.
 */

const TREAD = Array.from({ length: 24 }, (_, i) => i * 15);

export default function HeroSceneDrawn() {
  return (
    <svg viewBox="0 0 520 360" className="motion-art h-auto w-full" aria-hidden focusable="false">
      <defs>
        <radialGradient id="hs-rim" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#e5e7eb" />
          <stop offset="70%" stopColor="#9ca3af" />
          <stop offset="100%" stopColor="#4b5563" />
        </radialGradient>
        <linearGradient id="hs-oil" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="#fde68a" />
          <stop offset="55%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#b45309" />
        </linearGradient>
        <linearGradient id="hs-bat" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="#374151" />
          <stop offset="100%" stopColor="#111827" />
        </linearGradient>
        <pattern id="hs-track" width="18" height="14" patternUnits="userSpaceOnUse">
          <path d="M0 14 L6 0 H12 L6 14Z" fill="rgba(255,255,255,0.14)" />
        </pattern>
      </defs>

      {/* ground + tread track laid behind the tyre */}
      <line x1="10" y1="306" x2="510" y2="306" stroke="rgba(255,255,255,0.12)" strokeWidth="2" />
      <rect
        x="10" y="308" width="250" height="14" fill="url(#hs-track)"
        style={{ transformOrigin: "0% 50%", transformBox: "fill-box", animation: "track-lay 1.4s var(--ease-out) both" }}
      />

      {/* tyre */}
      <g style={{ transformOrigin: "50% 50%", transformBox: "fill-box", animation: "tyre-roll-in 1.4s var(--ease-out) both" }}>
        <circle cx="200" cy="220" r="86" fill="#111827" />
        {TREAD.map((deg) => (
          <rect key={deg} x="196" y="130" width="8" height="16" rx="2" fill="#1f2937" transform={`rotate(${deg} 200 220)`} />
        ))}
        <circle cx="200" cy="220" r="62" fill="#1f2937" />
        <circle cx="200" cy="220" r="46" fill="url(#hs-rim)" />
        {[0, 72, 144, 216, 288].map((deg) => (
          <rect key={deg} x="196" y="180" width="8" height="34" rx="4" fill="#6b7280" transform={`rotate(${deg} 200 220)`} />
        ))}
        <circle cx="200" cy="220" r="12" fill="#374151" stroke="#f59e0b" strokeWidth="3" />
      </g>

      {/* oil drop falls onto the hub cap, then splashes */}
      <g style={{ transformOrigin: "50% 100%", transformBox: "fill-box", animation: "drop-fall 0.9s 1.3s var(--ease-in) both" }}>
        <path d="M200 182 C192 194 188 200 188 206 a12 12 0 0 0 24 0 C212 200 208 194 200 182Z" fill="url(#hs-oil)" />
      </g>
      <circle
        cx="200" cy="208" r="18" fill="none" stroke="#fbbf24" strokeWidth="3"
        style={{ transformOrigin: "50% 50%", transformBox: "fill-box", animation: "splash 0.6s 2.15s var(--ease-out) both" }}
      />

      {/* battery charges cell by cell */}
      <g transform="translate(340 196)">
        <rect x="0" y="12" width="150" height="98" rx="10" fill="url(#hs-bat)" stroke="#4b5563" strokeWidth="2" />
        <rect x="22" y="2" width="24" height="12" rx="3" fill="#9ca3af" />
        <rect x="104" y="2" width="24" height="12" rx="3" fill="#9ca3af" />
        <text x="34" y="10" fontSize="12" fill="#111827" fontWeight="700" textAnchor="middle">−</text>
        <text x="116" y="11" fontSize="12" fill="#111827" fontWeight="700" textAnchor="middle">+</text>
        {[0, 1, 2, 3, 4].map((i) => (
          <rect
            key={i} x={14 + i * 26} y="30" width="20" height="64" rx="3" fill={i === 4 ? "#22c55e" : "#f59e0b"}
            style={{
              transformOrigin: "50% 100%",
              transformBox: "fill-box",
              animation: `cell-charge 0.3s ${2.3 + i * 0.18}s var(--ease-out) both`,
            }}
          />
        ))}
        {/* spark on the + terminal when full */}
        <g style={{ transformOrigin: "50% 50%", transformBox: "fill-box", animation: "spark 0.6s 3.3s var(--ease-out) both" }}>
          <path d="M118 -22 L108 -4 H116 L112 10 L126 -10 H118Z" fill="#fde047" />
        </g>
      </g>
    </svg>
  );
}
