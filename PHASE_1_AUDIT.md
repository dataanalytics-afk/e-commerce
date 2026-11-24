# Phase 1 audit — Oltimo storefront

## Existing system and what to keep

- `frontend/`: Next.js 16 App Router, React 19, TypeScript, Tailwind 4. Keep the existing routes, catalogue components, image pipeline, cart state, and API client.
- `backend/`: Express 5, TypeScript, PostgreSQL with Drizzle ORM. It already has auth, roles/permissions, products, categories, variants, media, addresses, orders, enquiries, and admin routes. Keep Drizzle instead of replacing a working data layer with Prisma.
- `crm/`: separate Next.js application for MIS and sales operations. Keep it separate from the customer storefront.
- Existing public site routes include home, shop, finder, product/variant detail, checkout, order detail, about, services, contact, login, signup, and customer/admin dashboards.

## Phase 1 changes

- Added `next-themes` to the storefront. The initial theme follows the device, a header control switches Day/Night, and the chosen theme persists. The theme class is set before hydration to avoid a wrong-theme flash.
- Added shared light/dark colors, focus styling, reduced-motion behavior, and accessible theme controls with 44 px targets. Applied colors to the common shell, header, and neutral surfaces.
- Kept the current header/footer and routes. Removed footer links that pointed to `#`.

## Gaps for the planned phases

- The current home page includes a scroll-driven immersive showcase and other motion beyond the new performance brief. It needs review in Phase 2; no new car intro was added.
- Many feature sections still use fixed colors and need page-by-page Day/Night contrast review. The global neutral mapping is a bridge, not a substitute for that audit.
- Existing checkout/orders are not yet the specified Razorpay + verified webhook + shipping + GST invoice flow. There are no shipping or payment integrations in the current dependencies.
- The current auth uses signup/login; customer email OTP, abuse rate limits, and stronger admin audit logging remain to be designed.
- Product pages use `/products/[slug]`; category-specific SEO URLs and redirects remain for Phase 7.
- The old website URL was supplied as `[OLD_SITE_URL]`, so content provenance, certifications, testimonials, contact details, and product claims must be checked against the real old site before Phase 2 content work.

## Assumptions and architecture decision

- Treat `https://oltimo.co.in` (already referenced by the code for the logo) as a possible old site, pending confirmation of the exact URL.
- Retain the existing PostgreSQL/Drizzle/Express architecture. A migration to Prisma or Supabase would add risk without a Phase 1 benefit.
- Defer Vercel versus VPS until the backend, scheduled jobs, uploads, and deployment requirements are reviewed in Phase 8.
