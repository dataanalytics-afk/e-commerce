import Image from "next/image";
import Link from "next/link";
import styles from "./HomeHeroSlider.module.css";

const categories = [
  { name: "Lubricants", image: "/oltimo/automotive.webp", alt: "Oltimo automotive lubricant product", href: "/lubricants", note: "Browse the catalogue" },
  { name: "Batteries", image: "/showcase/battery.webp", alt: "Illustrative automotive battery", href: "/batteries", note: "Illustrative · enquire" },
  { name: "Tyres", image: "/showcase/tyre.webp", alt: "Illustrative vehicle tyre", href: "/tyres", note: "Illustrative · enquire" },
] as const;

export default function HomeHeroSlider() {
  return <section className={styles.hero} aria-labelledby="home-title"><div className={styles.inner}>
    <div className={styles.copy}><p className={styles.eyebrow}>OLTIMO LUBES & CHEMICALS</p><h1 id="home-title" className={styles.title}>For every journey. For every machine.</h1><p className={styles.description}>Explore Oltimo lubricants, and tell our team what batteries or tyres you need. One place for automotive and industrial enquiries.</p><div className={styles.actions}><Link className={styles.primary} href="#categories">Explore products <span aria-hidden="true">↗</span></Link><Link className={styles.secondary} href="/contact">Request a quote</Link></div><a className={styles.whatsapp} href="https://wa.me/919717139396">Speak with Oltimo on WhatsApp <span aria-hidden="true">↗</span></a></div>
    <div className={styles.visual} aria-label="Oltimo product categories"><div className={styles.visualHeading}><span>THE OLTIMO RANGE</span><span>01 / 03</span></div><div className={styles.cards}>{categories.map((category, index) => <Link key={category.name} href={category.href} className={styles.card}><span className={styles.cardNumber}>0{index + 1}</span><div className={styles.imageWrap}><Image src={category.image} alt={category.alt} fill priority={index === 0} sizes="(max-width: 600px) 30vw, (max-width: 900px) 28vw, 15vw" className={styles.image} /></div><span className={styles.cardName}>{category.name}</span><span className={styles.cardNote}>{category.note}</span></Link>)}</div><p className={styles.visualFooter}>Lubricants · Batteries · Tyres</p></div>
  </div></section>;
}
