"use client";

/* eslint-disable @next/next/no-img-element -- transparent PNGs animated with CSS; sizes are fixed by the layout */
import { useState } from "react";
import HeroSceneDrawn from "@/components/HeroSceneDrawn";

/**
 * Hero "workshop" scene with real product photos, played once on load:
 *   tyre.png    rolls in from the left (side-on tyre photo, transparent)
 *   oil.png     tilts and pours a drop
 *   battery.png charges: a level bar fills and the battery glows
 * Put the files in /public/hero/. If any is missing, the drawn version shows.
 * Decorative (aria-hidden); reduced motion shows the final frame.
 */

const IMAGES = { tyre: "/hero/tyre.png", oil: "/hero/oil.png", battery: "/hero/battery.png" };

export default function HeroScene() {
  const [missing, setMissing] = useState(false);
  const [loaded, setLoaded] = useState(0);
  if (missing) return <HeroSceneDrawn />;

  const onLoad = () => setLoaded((n) => n + 1);
  const onError = () => setMissing(true);
  const ready = loaded >= 3; // start the show only once all three photos are in

  const play = (animation: string): React.CSSProperties => (ready ? { animation } : { opacity: 0 });

  return (
    <div className="motion-art relative aspect-[13/9] w-full" aria-hidden>
      {/* floor shadow + tread track */}
      <div className="absolute bottom-[8%] left-[2%] right-[2%] h-px bg-white/15" />
      <div
        className="absolute bottom-[4%] left-[2%] h-[4%] w-[52%] origin-left rounded-sm opacity-40"
        style={{
          backgroundImage: "repeating-linear-gradient(115deg, rgba(255,255,255,.35) 0 6px, transparent 6px 16px)",
          ...play("track-lay 1.4s var(--ease-out) both"),
        }}
      />

      {/* tyre */}
      <img
        src={IMAGES.tyre}
        alt=""
        onLoad={onLoad}
        onError={onError}
        className="absolute bottom-[8%] left-[4%] w-[46%] drop-shadow-[0_24px_30px_rgba(0,0,0,0.6)]"
        style={play("tyre-roll-in 1.5s var(--ease-out) both")}
      />

      {/* oil can tilts and pours a drop onto the tyre */}
      <div className="absolute right-[34%] top-[2%] w-[24%]" style={play("rise-in 0.3s 1.2s var(--ease-out) both")}>
        <img
          src={IMAGES.oil}
          alt=""
          onLoad={onLoad}
          onError={onError}
          className="w-full origin-bottom-left drop-shadow-[0_18px_24px_rgba(0,0,0,0.55)]"
          style={play("can-pour 1.6s 1.5s ease-in-out both")}
        />
        <span
          className="absolute left-[2%] top-[18%] block h-4 w-3 rounded-[50%_50%_50%_50%/60%_60%_40%_40%] bg-gradient-to-b from-amber-200 to-amber-600"
          style={play("photo-drop 0.9s 2s var(--ease-in) both")}
        />
      </div>

      {/* battery charges */}
      <div className="absolute bottom-[8%] right-[1%] w-[36%]" style={play("rise-in 0.3s 0.9s var(--ease-out) both")}>
        <div
          className="absolute inset-[10%] rounded-full bg-amber-400/40 blur-2xl"
          style={play("glow-once 1.2s 2.6s var(--ease-out) both")}
        />
        <img
          src={IMAGES.battery}
          alt=""
          onLoad={onLoad}
          onError={onError}
          className="relative w-full drop-shadow-[0_24px_30px_rgba(0,0,0,0.6)]"
        />
        <div className="relative mx-auto mt-3 h-2 w-3/4 overflow-hidden rounded-full bg-white/15">
          <div
            className="h-full origin-left rounded-full bg-gradient-to-r from-amber-400 via-amber-300 to-emerald-400"
            style={play("level-fill 1.2s 2.4s var(--ease-out) both")}
          />
        </div>
      </div>
    </div>
  );
}
