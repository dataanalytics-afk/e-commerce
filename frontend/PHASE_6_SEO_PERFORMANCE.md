# Phase 6: SEO and performance audit

## Implemented

- Added permanent redirects for the old About, Contact, and three category URLs, alongside existing old product URL redirects.
- Added breadcrumb structured data to live product pages.
- Deferred the interactive product grid until it approaches the viewport on the home and lubricants pages; reduced the legacy product data sent to the browser.
- Optimized the lubricants hero image from 112,782 to 54,726 bytes; stopped preloading the decorative mono font; removed the shared page motion layer.
- Added `scripts/measure-scroll.mjs` for repeatable local scroll sampling.

## Local measurements

Production build served locally at `localhost:3100`. Lighthouse 13.6, mobile, DevTools throttling. Scores vary between runs. These are lab results, not real user metrics.

| Page | Baseline performance | Latest measured performance | SEO | Baseline LCP | Latest measured LCP | Latest measured CLS |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Home | 72 | 77 | 100 | 2.45 s | 2.52 s | 0 |
| Lubricants | 70 | 73 | 100 | 2.37 s | 2.22 s | 0 |

The latest home run preceded the final shared motion removal. The latest lubricants run preceded that removal and the last intersection threshold change. These changes need a fresh production run to quantify their effect.

Headless Chrome scroll sampling at 390 × 844, 4× CPU throttle, 180 animation frames: home had 3 frames above 20 ms and an estimated 2 missed 60 Hz frames; lubricants had 23 frames above 20 ms and an estimated 6 missed 60 Hz frames. This is not a 144 Hz test. INP requires real user or interaction measurement.

## Remaining performance work

The requested 95+ mobile Lighthouse score and sub 2 second LCP are not yet met. Measure again on the deployed host, profile main-thread work and image delivery, and prioritize the largest observed bottleneck. Gather field Core Web Vitals for INP. Use a 144 Hz display and browser performance tooling to assess dropped frames at that refresh rate.

Set `SITE_URL` to the public canonical domain on deployment, then verify `sitemap.xml`, `robots.txt`, structured data, and redirects on that host. Submit the sitemap through Google Search Console after launch.
