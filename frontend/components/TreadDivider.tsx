/** A strip of tyre-tread chevrons between sections (static, decorative) */
export default function TreadDivider({ dark = false }: { dark?: boolean }) {
  return (
    <div aria-hidden className={`h-5 w-full ${dark ? "bg-gray-950" : "bg-[var(--background)]"}`}>
      <svg className="h-full w-full" preserveAspectRatio="none">
        <defs>
          <pattern id={dark ? "tread-dark" : "tread-light"} width="28" height="20" patternUnits="userSpaceOnUse">
            <path d="M0 20 L9 0 H17 L8 20Z M14 20 L23 0 H28 V4 L21 20Z" fill={dark ? "rgba(255,255,255,0.08)" : "rgba(17,24,39,0.07)"} />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${dark ? "tread-dark" : "tread-light"})`} />
      </svg>
    </div>
  );
}
