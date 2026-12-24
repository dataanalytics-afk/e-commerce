# Oltimo commerce

Storefront and API for Oltimo. The staff CRM frontend is a **sibling project**, `../crm/`, not part of this commerce repository. Both frontends talk to the commerce backend; the backend can serve the web and CRM APIs together or as separate processes.

| Component | Stack | Default local URL |
| --- | --- | --- |
| [Storefront](frontend/README.md) | Next.js / React | `http://localhost:3000` |
| [Backend](backend/README.md) | Express / PostgreSQL / Drizzle | `http://localhost:5000` |
| [CRM frontend](../crm/README.md) | Next.js / React | `http://localhost:3001` |

## Local setup (PowerShell)

Install Node.js (use an active LTS release; Next.js 16 requires Node 20.9+), npm and PostgreSQL. Create an empty database and supply a connection string for it. Commands below assume you start in `commerce/`; open separate terminals for long-running processes.

1. Install **all three** backend package trees (root scripts invoke service scripts, but the root is not an npm workspace):

   ```powershell
   cd backend
   npm ci
   npm --prefix web ci
   npm --prefix crm ci
   Copy-Item web/.env.example web/.env
   Copy-Item crm/.env.example crm/.env
   ```

   Set `DATABASE_URL` and the **same** `JWT_SECRET` (at least 32 characters) in both files; set `CORS_ORIGIN=http://localhost:3000,http://localhost:3001` on both. Use your own credentials, never commit `.env` files. See [backend configuration](backend/README.md#configuration) for service-specific requirements. For a clean database, run the web-owned migrations first, then start the combined API:

   ```powershell
   npm run db:migrate
   npm run dev
   ```

   `npm run dev` also runs web migrations before watching. The combined API listens on the **web** `PORT` (default 5000). Check `http://localhost:5000/api/v1/health` and `/api/v1/ready` (the latter checks PostgreSQL).

2. Start the shop in another terminal:

   ```powershell
   cd frontend
   npm ci
   Copy-Item .env.example .env.local
   npm run dev
   ```

   Set `NEXT_PUBLIC_API_URL=http://localhost:5000/api/v1` and `SITE_URL=http://localhost:3000` in `frontend/.env.local`.

3. Optional: start the [CRM](../crm/README.md) in a third terminal from its sibling directory, with its own `.env.local` pointing at the combined backend. CRM login uses an **employee ID**, not the storefront email login.

For separate backend processes, distinct ports, deployments, migration ownership and admin recovery, follow the [backend guide](backend/README.md). Production commands are `npm run build` then `npm start` for each app after configuration; review provider credentials, public API URLs and CORS before deploying. Do not run independent migration writers against the shared database.

## What is implemented

The storefront has product/catalogue pages, customer email/password signup and login, cart, checkout, order pages and a web admin area. The API includes catalogue, orders, addresses, enquiries, auth and role-protected admin routes; the CRM API supplies staff, MIS and sales routes. Customer email OTP is **not** implemented. The legacy catalogue import contains lubricant listings; do not assume complete tyre/battery inventory or comprehensive legacy redirects without verifying the source data.

## Checks

```powershell
cd backend
npm run ci
npm run build
```

```powershell
cd frontend
npm run lint
npm run test:catalog
npm run build
```

For CRM checks, see [its README](../crm/README.md#checks). These commands need installed dependencies; builds and integration behavior can additionally require a configured backend and database. For provider integration and scheduler configuration see the [backend guide](backend/README.md).
