# Oltimo storefront

Next.js 16 storefront for Oltimo, backed by the [commerce web API](../backend/README.md). The sibling [CRM frontend](../../crm/README.md) is a separate staff app, not a customer login screen.

## Run locally (PowerShell)

From `commerce/frontend/`, with Node.js 20.9+ (an active LTS release recommended) and npm:

```powershell
npm ci
Copy-Item .env.example .env.local
# Edit .env.local to match your backend and local origin.
npm run dev
```

The site runs at `http://localhost:3000`. Set these in `.env.local` (example only, no secrets):

```dotenv
NEXT_PUBLIC_API_URL=http://localhost:5000/api/v1
SITE_URL=http://localhost:3000
```

`NEXT_PUBLIC_API_URL` is the **web API base**, including `/api/v1`; it is exposed in the browser, so do not put secrets in it. `SITE_URL` sets absolute SEO URLs (without a trailing slash); set it to the public site URL in deployment. Start the [backend](../backend/README.md#install-and-run-powershell) first with PostgreSQL, both backend env files and web migrations. The backend's `CORS_ORIGIN` must include this site's exact origin. For production use `npm run build` then `npm start`, with the production API URL and site URL configured at build time. `next.config.ts` sets `output: "standalone"` for deployment packaging.

## Accounts and pages

Customers register at `/signup` and sign in at `/login` with email and password. Web admin accounts are managed by the backend web seed or migration; `npm run db:seed` from `commerce/backend/` uses `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` (12+ characters) from the process environment to create an admin if one does not exist. This is **not** a CRM employee account. Role permissions gate admin API actions; see [backend auth and recovery](../backend/README.md#database-ownership-and-auth). There is no customer email OTP login.

The app includes home and catalogue/product detail routes, cart and checkout, order details, customer and admin dashboards, and admin catalogue/order management. Browser cart state and API token refresh live under `lib/`; don't rely on cart data as server-side stock. Order placement reserves stock, pending customer cancellation returns it, and admin status changes may adjust stock. Inactive products are excluded from public catalogue views. `app/sitemap.ts` adds active API products when the configured API responds, alongside known legacy product URLs. The legacy product redirects in `next.config.ts` cover recorded products and a few category pages, not a complete old-site redirect inventory. Tyres/batteries have pages, but do not assume imported product stock is complete.

## Checks and troubleshooting

```powershell
npm run lint
npm run test:catalog
npm run build
```

`test:catalog` covers catalogue CSV parsing, not the whole storefront. If API data is missing, confirm `NEXT_PUBLIC_API_URL` includes `/api/v1`, the backend `/api/v1/ready` succeeds, and `CORS_ORIGIN` permits the frontend origin. If sitemap or metadata points to the wrong host, check `SITE_URL`. Backend payment, shipping and media integrations require their own provider credentials; see [backend configuration](../backend/README.md#configuration).
