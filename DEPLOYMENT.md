# Deployment and handover

## Hosting choice

Use the existing Render web service for the Express API and its managed PostgreSQL database. For the Next.js 16 storefront, **Vercel is the simplest production target** because it runs the repository's native Next.js build and server routes without a separate Workers adapter. A VPS adds server, TLS, process supervision and patching work with no current benefit. The existing Cloudflare Workers frontend can stay in use; a fresh Workers deployment needs a tested Next.js adapter or Cloudflare's framework auto-configuration, not just the output of `next build`. Do not switch the public domain until the new frontend passes the checks below.

Cloudflare's [Next.js deployment guide](https://developers.cloudflare.com/workers/framework-guides/web-apps/nextjs/) currently recommends vinext for new Workers setups. Render documents [HTTP readiness checks](https://render.com/docs/health-checks). These are the authoritative setup references if the hosting configuration changes.

## Required configuration

The app reads environment variables from `backend/.env.example` and `frontend/.env.example`. Set them in the hosting platform, not in tracked files.

| Service | Key settings |
| --- | --- |
| API on Render | `NODE_ENV=production`, `DATABASE_URL`, `JWT_SECRET`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `CORS_ORIGIN` |
| Storefront | `NEXT_PUBLIC_API_URL=https://<api-host>/api/v1`, `SITE_URL=https://<public-storefront-host>` |
| Payments and shipping | Razorpay keys and webhook secret, Shiprocket credentials, `SHIPPING_ORIGIN_PIN`, `SHIPPING_INCLUDED_IN_PRICES` after confirming the pricing policy |
| Invoices | Seller GST identity and signature fields listed in `backend/.env.example` |
| Email | `BREVO_API_KEY` and `MAIL_FROM`, or the SMTP settings in `backend/.env.example` |
| CRM scheduler | `MIS_SCHEDULER_ENABLED=true` on exactly one API instance, or `CRON_SECRET` plus the GitHub cron workflow; configure the intended mode before launch |

`CORS_ORIGIN` must include the exact storefront and CRM origins, separated by commas. For the public site, `SITE_URL` must match the domain actually serving this build; it controls canonical URLs, structured data and the sitemap. Use test Razorpay keys and a test webhook until the full payment and refund flow is verified. Do not put service credentials in `NEXT_PUBLIC_*` values.

## Database release order

1. Back up the database and record the currently deployed commit and service environment settings.
2. Determine which SQL migrations have already been applied. The Drizzle journal covers `0000` through `0002_freezing_jubilee`; the hand-written files from `0003` onward are outside it. `0002_refresh_tokens.sql` overlaps the journaled `0002` and must not be applied again to a database already migrated through Drizzle.
3. On a new database, run `npm run db:migrate` in `backend/`, then reconcile the hand-written SQL files before applying them. For example, `0003_product_media.sql` repeats the `media_type` enum already created by the journaled `0002` migration. A clean automated bootstrap for the full schema has not yet been consolidated. On an existing database, apply only missing migrations. Phase 6 adds `0019_admin_audit.sql` and `0020_coupons.sql`.
4. Run `npm run db:seed` only for initial roles and permissions after reviewing its account behavior. Change the seeded admin password before giving access.
5. Deploy the API, then the storefront. Configure the Razorpay webhook endpoint and provider credentials only after the API is healthy.

## Service settings

For Render, use root directory `backend`, build command `npm ci && npm run build`, start command `npm start`, and HTTP health check path `/api/v1/ready`. The API listens on `PORT` and binds through Express. A 200 readiness response means PostgreSQL answered a probe; 503 means traffic should not be sent to that instance. `/api/v1/health` only confirms the process is responding.

For Vercel, use root directory `frontend`, framework preset Next.js, install command `npm ci`, and build command `npm run build`. Set the two frontend environment variables for every target environment. If retaining Cloudflare Workers, follow its current adapter guide and verify SSR product pages, image optimization, redirects and `/sitemap.xml` on a preview Worker before moving traffic.

## Release smoke checks

1. Confirm `GET /api/v1/health` and `GET /api/v1/ready` return 200, then open the storefront on a phone and desktop browser.
2. Check the homepage, all three categories, a legacy lubricant page, a live database product page, `/sitemap.xml` and `/robots.txt`.
3. Check one old `/product/.../` URL returns 301 to its mapped page. Confirm the final domain in canonical tags and sitemap entries.
4. Sign in as admin. Check inventory, customers, orders, shipments, coupons, enquiries and activity. Run a coupon quote and a test order using test payment credentials. Confirm the invoice total equals the discounted paid amount.
5. Check email test delivery, order notification status, and CRM scheduled jobs. Confirm only one scheduler mode is active.
6. Review browser console errors, API logs, Render readiness, Cloudflare Workers logs or Vercel function logs, and mobile Lighthouse/Core Web Vitals. Build success does not establish the requested 90+ scores.

## Monitoring and recovery

- Render can poll `/api/v1/ready` as its HTTP health check. The GitHub keep-alive workflow also checks this URL; set repository variable `BACKEND_READY_URL` if the API host changes. Configure failure notifications in GitHub/Render so a failed check is noticed.
- Production API logs go to stdout/stderr for Render collection. Successful health and readiness checks are omitted from request logs; failures remain visible. Request query strings are not logged. Cloudflare Workers logging and issue detection should be enabled for a Workers deployment.
- Review payment webhook failures, notification failures, shipment reviews and MIS job failures in their existing logs and admin/CRM views. Do not treat an HTTP 200 health response as proof those external services work.
- To roll back code, redeploy the last known good commit on both services. Database migrations may add data or columns that older code ignores; do not automatically reverse them. Restore a database backup only with a reviewed data recovery plan because orders and payments may have occurred since the backup.

## Known handover limits

No production deployment, live payment, shipping, email or database migration is performed by this repository change. Full old-site URL coverage requires an old-site crawl or URL export. City SEO pages require verified local content. Customer email OTP, returns workflow, and production accessibility and performance measurements remain open work.
