"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import styles from "./ImmersiveShowcase.module.css";

type Props = { onSelectCategory: (slug: string) => void };

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const smooth = (value: number) => value * value * (3 - 2 * value);

function sectionProgress(element: HTMLElement | null) {
  if (!element) return 0;
  const rect = element.getBoundingClientRect();
  return clamp((window.innerHeight - rect.top) / (window.innerHeight + rect.height));
}

export default function ImmersiveShowcase({ onSelectCategory }: Props) {
  const hero = useRef<HTMLElement>(null);
  const car = useRef<HTMLDivElement>(null);
  const gears = useRef<HTMLElement>(null);
  const leftGear = useRef<HTMLDivElement>(null);
  const rightGear = useRef<HTMLDivElement>(null);
  const bottle = useRef<HTMLDivElement>(null);
  const oil = useRef<HTMLDivElement>(null);
  const tyres = useRef<HTMLElement>(null);
  const tyre = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    const render = () => {
      frame = 0;
      const h = hero.current;
      const travel = h ? Math.max(h.offsetHeight - window.innerHeight, 1) : 1;
      const heroProgress = h ? smooth(clamp(-h.getBoundingClientRect().top / travel)) : 0;
      const drive = reduced.matches ? 0.85 : heroProgress;
      if (car.current) {
        const scale = 0.38 + drive * 0.78;
        const x = (1 - drive) * Math.min(window.innerWidth * 0.12, 160);
        const y = (1 - drive) * -65;
        car.current.style.transform = `translate(-50%, -50%) translate3d(${x}px, ${y}px, 0) scale(${scale})`;
      }
      const gearProgress = reduced.matches ? 0.7 : smooth(sectionProgress(gears.current));
      if (leftGear.current) leftGear.current.style.transform = `rotate(${gearProgress * 440}deg)`;
      if (rightGear.current) rightGear.current.style.transform = `rotate(${-gearProgress * 440 + 9}deg)`;
      if (bottle.current) bottle.current.style.transform = `translate3d(0, ${(1 - gearProgress) * 95}px, 0)`;
      if (oil.current) oil.current.style.transform = `scaleX(${gearProgress})`;
      const tyreProgress = reduced.matches ? 0.65 : smooth(sectionProgress(tyres.current));
      if (tyre.current) tyre.current.style.transform = `translate3d(${(tyreProgress - 0.4) * Math.min(window.innerWidth * 0.55, 650)}px, 0, 0) rotate(${tyreProgress * 380}deg)`;
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(render); };
    render();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    reduced.addEventListener("change", schedule);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      reduced.removeEventListener("change", schedule);
    };
  }, []);

  return (
    <div className={styles.showcase}>
      <section ref={hero} className={styles.drive} aria-label="Oltimo automotive showcase">
        <div className={styles.driveStage}>
          <div className={styles.horizon} />
          <div className={styles.road} />
          <div className={styles.carShadow} />
          <div ref={car} className={styles.car}>
            <Image src="/showcase/car.webp" alt="Black performance car approaching on a dark road" fill priority sizes="(max-width: 768px) 100vw, 85vw" className={styles.contain} />
          </div>
          <div className={styles.heroCopy}>
            <p className={styles.kicker}>OLTIMO LUBRICANTS & CHEMICALS</p>
            <h1>Made for the road ahead.</h1>
            <p>Reliable power. Smooth performance. Grip you can trust.</p>
            <a href="#showcase-categories" className={styles.primaryLink}>Explore the range <span aria-hidden="true">↗</span></a>
          </div>
          <p className={styles.scrollCue}>Scroll to drive forward</p>
        </div>
      </section>

      <section id="showcase-categories" className={styles.intro}>
        <p className={styles.kicker}>FIND YOUR FIT</p>
        <h2>What does your vehicle need?</h2>
        <div className={styles.categoryLinks}>
          <a href="#showcase-batteries">Batteries <span>01</span></a>
          <a href="#showcase-lubricants">Lubricants <span>02</span></a>
          <a href="#showcase-tyres">Tyres <span>03</span></a>
        </div>
      </section>

      <section id="showcase-batteries" className={styles.shelfSection} aria-labelledby="battery-title">
        <div className={styles.sectionHeading}>
          <p className={styles.kicker}>01 / BATTERIES</p>
          <h2 id="battery-title">Power that is ready when you are.</h2>
        </div>
        <div className={styles.shelf}>
          <Image src="/showcase/shelf.webp" alt="Two-bay industrial steel battery shelf" fill sizes="100vw" className={styles.shelfPhoto} />
          <div className={styles.batteryColumn}>
            <Image src="/showcase/battery.webp" alt="Automotive battery" width={500} height={500} sizes="(max-width: 700px) 37vw, 21vw" />
          </div>
          <div className={`${styles.batteryColumn} ${styles.batteryRight}`}>
            <Image src="/showcase/battery.webp" alt="Automotive battery" width={500} height={500} sizes="(max-width: 700px) 37vw, 21vw" />
          </div>
        </div>
        <div className={styles.sectionFoot}>
          <p>Two clear bays. One sturdy shelf level. Built around the product.</p>
          <button type="button" onClick={() => onSelectCategory("batteries")}>Shop batteries <span aria-hidden="true">↗</span></button>
        </div>
      </section>

      <section ref={gears} id="showcase-lubricants" className={styles.gearSection} aria-labelledby="lubricant-title">
        <div className={styles.gearCopy}>
          <p className={styles.kicker}>02 / LUBRICANTS</p>
          <h2 id="lubricant-title">Protection where metal meets metal.</h2>
          <p>See the gears turn as the lubricant rises through the mechanism.</p>
          <button type="button" onClick={() => onSelectCategory("lubricants")}>Shop lubricants <span aria-hidden="true">↗</span></button>
        </div>
        <div className={styles.mechanism} aria-hidden="true">
          <div ref={leftGear} className={`${styles.gear} ${styles.gearLeft}`}><Image src="/showcase/gear.webp" alt="" fill sizes="32vw" className={styles.contain} /></div>
          <div ref={rightGear} className={`${styles.gear} ${styles.gearRight}`}><Image src="/showcase/gear.webp" alt="" fill sizes="32vw" className={styles.contain} /></div>
          <div ref={oil} className={styles.oilFlow} />
          <div ref={bottle} className={styles.bottle}><Image src="/showcase/lubricant.webp" alt="" fill sizes="24vw" className={styles.contain} /></div>
        </div>
      </section>

      <section ref={tyres} id="showcase-tyres" className={styles.tyreSection} aria-labelledby="tyre-title">
        <div className={styles.tyreCopy}>
          <p className={styles.kicker}>03 / TYRES</p>
          <h2 id="tyre-title">Real grip starts at the road.</h2>
          <p>Purposeful tread, reliable control, and confidence in every turn.</p>
          <button type="button" onClick={() => onSelectCategory("tyres")}>Shop tyres <span aria-hidden="true">↗</span></button>
        </div>
        <div className={styles.asphalt} />
        <div ref={tyre} className={styles.rollingTyre}><Image src="/showcase/tyre.webp" alt="Photorealistic tyre and alloy wheel" fill sizes="(max-width: 700px) 70vw, 38vw" className={styles.contain} /></div>
        <div className={styles.tyreShadow} />
      </section>
    </div>
  );
}
