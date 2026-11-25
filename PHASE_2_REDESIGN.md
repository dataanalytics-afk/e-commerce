# Homepage redesign — Phase 2

The homepage now presents all three categories from the first screen, followed by category cards, company background, core portfolio, services, Oltimo's stated approach, current store products, listed credentials, partner context, dealer enquiry, resources, FAQs and contact information.

## Content source

Company descriptions, portfolio, services, credentials, addresses, WhatsApp number, brochure and blog links were checked against [Oltimo's current site](https://oltimo.co.in/). The homepage uses local Oltimo product images already in the project. Battery and tyre images are labelled illustrative because Oltimo has not supplied product data for those categories.

## Items awaiting confirmation

- Partner logos: the existing site displays them, but this page does not reproduce them until use is approved.
- Credential scope and current validity: the page names credentials displayed by Oltimo and directs visitors to request current certificates.
- Battery and tyre specifications, prices and availability.
- “7+ years” and “100+ workforce” are deliberately omitted because they are unverified.
- Blog preview: the site links to the published blog without inventing an article title or date.

## Verification

- `npm.cmd run lint`: passed.
- `npm.cmd run build`: passed, with the homepage statically generated.
- Mobile browser inspection and measured frame rate / Core Web Vitals remain part of the Phase 6 performance audit.
