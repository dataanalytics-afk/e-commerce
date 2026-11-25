# Phase 7: SEO, redirects, performance and accessibility

## Implemented

- `sitemap.xml` lists the public pages, 23 imported legacy lubricant pages, and active database products when the backend API is available. It is generated on request so new products can appear without a frontend rebuild.
- `robots.txt` points to the sitemap and disallows checkout, account, dashboard and order URLs. Those route groups also emit `noindex` metadata.
- The 23 source product URLs recorded in `frontend/data/old-site-products.json` redirect with HTTP 301 to their new lubricant pages, with or without a trailing slash. The source map has 23 unique paths.
- Public landing pages have canonical URLs. Legacy product pages have unique titles, descriptions, Open Graph metadata, Product and BreadcrumbList JSON-LD. The homepage has Organization JSON-LD and the contact page has LocalBusiness JSON-LD. Price and availability are emitted only when recorded in the catalogue.
- Database product pages now fetch product data on the server and render it in the initial HTML when the API is reachable. Their titles, canonical URL, Open Graph data and Product JSON-LD use live product data.
- A visible-on-focus skip link and global focus indicator improve keyboard navigation. The hero preloads only its first category image; the remaining images load normally.

## Configuration and verification

Set `SITE_URL` to the final public website origin and `NEXT_PUBLIC_API_URL` to the backend API origin. Both are already listed in `frontend/.env.example`. The backend must be reachable by the frontend server for live product metadata and sitemap entries.

`npm run build` and `npm run lint` pass in `frontend`. Check `/sitemap.xml`, `/robots.txt`, one old product URL, one legacy product page, and one live database product page after deployment. Confirm the website hostname points to the new app before relying on the old URL redirects.

## Remaining evidence needed

The source catalogue contains 23 old product URLs. A complete old-site URL inventory has not been supplied, so other old pages cannot be mapped responsibly yet. City landing pages need verified local content and service area details. Core Web Vitals and Lighthouse targets need a production URL and mobile field or lab measurements; a successful build does not prove those scores. A browser accessibility audit with keyboard and screen reader testing is still needed on the deployed site.
