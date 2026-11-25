"use client";

import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

export default function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);
  const isNight = mounted && resolvedTheme === "dark";
  return <button type="button" className="theme-toggle" aria-label={isNight ? "Switch to day theme" : "Switch to night theme"} title={isNight ? "Day theme" : "Night theme"} onClick={() => setTheme(isNight ? "light" : "dark")}>
    <span aria-hidden="true">{isNight ? <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4"/></svg> : <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M20 15.5A8 8 0 0 1 8.5 4a8 8 0 1 0 11.5 11.5Z"/></svg>}</span>
    <span className="hidden sm:inline">{isNight ? "Day" : "Night"}</span>
  </button>;
}
