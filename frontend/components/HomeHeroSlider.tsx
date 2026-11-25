"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import styles from "./HomeHeroSlider.module.css";

const categories = [
  { name: "Lubricants", image: "/oltimo/automotive.webp", alt: "Oltimo UTTO Plus tractor transmission oil", href: "/lubricants", note: "Oltimo product photo" },
  { name: "Batteries", image: "/showcase/battery.webp", alt: "Illustrative automotive battery", href: "/batteries", note: "Illustrative image" },
  { name: "Tyres", image: "/showcase/tyre.webp", alt: "Illustrative vehicle tyre", href: "/tyres", note: "Illustrative image" },
] as const;

const slides = [
  { eyebrow: "THE OLTIMO RANGE", title: "Oils. Batteries. Tyres.", body: "Explore the three product categories in one place. Find Oltimo lubricants in the current catalogue and enquire about batteries or tyres.", href: "#categories", action: "Explore the range" },
  { eyebrow: "LUBRICANTS", title: "Lubrication for work and the road.", body: "Browse Oltimo automotive oils, industrial oils, greases and specialty lubricants.", href: "/lubricants", action: "Browse lubricants" },
  { eyebrow: "BATTERIES", title: "Find the battery you need.", body: "Battery specifications and availability are being prepared. Tell our team what vehicle or application you have in mind.", href: "/batteries", action: "Explore batteries" },
  { eyebrow: "TYRES", title: "Find the tyre you need.", body: "Tyre sizes and availability are being prepared. Share your vehicle or size requirements with our team.", href: "/tyres", action: "Explore tyres" },
] as const;

export default function HomeHeroSlider() {
  const [active, setActive] = useState(0);
  const slide = slides[active];

  return (
    <section aria-label="Explore Oltimo products" className={styles.hero}>
      <div className={styles.inner}>
        <div className={styles.copy} aria-live="polite">
          <span className={styles.eyebrow}><span className={styles.dot} />{slide.eyebrow}</span>
          <h1 className={styles.title}>{slide.title}</h1>
          <p className={styles.description}>{slide.body}</p>
          <div className={styles.actions}>
            <Link className={styles.primary} href={slide.href}>{slide.action}<span aria-hidden>↗</span></Link>
            <Link className={styles.secondary} href="/contact">Talk to Oltimo</Link>
          </div>
          <div className={styles.tabs} role="group" aria-label="Choose a product highlight">
            {slides.map((item, index) => <button type="button" key={item.eyebrow} onClick={() => setActive(index)} aria-pressed={active === index} className={`${styles.tab} ${active === index ? styles.selected : ""}`}>{index === 0 ? "All three" : categories[index - 1].name}</button>)}
          </div>
        </div>
        <div className={styles.visual}>
          <div className={styles.visualHeading}><span>THREE CATEGORIES</span><span>ONE PLACE</span></div>
          <div className={styles.cards}>
            {categories.map((category, index) => (
              <Link key={category.name} href={category.href} className={`${styles.card} ${active > 0 && active !== index + 1 ? styles.dimmed : ""}`}>
                <span className={styles.cardNumber}>0{index + 1}</span>
                <div className={styles.imageWrap}><Image src={category.image} alt={category.alt} fill priority={index === 0} sizes="(max-width: 768px) 30vw, 16vw" className={styles.image} /></div>
                <span className={styles.cardName}>{category.name}</span>
                <span className={styles.cardNote}>{category.note}</span>
              </Link>
            ))}
          </div>
          <div className={styles.visualFooter}><span>PRODUCTS FOR EVERY JOURNEY</span><span aria-hidden>OLTIMO / 2026</span></div>
        </div>
      </div>
    </section>
  );
}
