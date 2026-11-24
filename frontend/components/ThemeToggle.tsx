"use client";

import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

export default function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);

  return (
    <button
      type="button"
      className="theme-toggle"
      aria-label={mounted && resolvedTheme === "dark" ? "Switch to day theme" : "Switch to night theme"}
      title={mounted && resolvedTheme === "dark" ? "Day theme" : "Night theme"}
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
    >
      <span aria-hidden="true">{mounted && resolvedTheme === "dark" ? "☀" : "☾"}</span>
      <span className="hidden sm:inline">{mounted && resolvedTheme === "dark" ? "Day" : "Night"}</span>
    </button>
  );
}
