# Oltimo commerce

This Git repository contains the Oltimo storefront and commerce API. The CRM is a separate sibling Git repository at `../crm/` in the local workspace and calls this API.

| Folder | Stack | Local port |
| --- | --- | --- |
| `frontend/` | Next.js 16, React, Tailwind | 3000 |
| `backend/` | Express, PostgreSQL, Drizzle | 5000 |

## Run locally

Use Node.js 24 or a compatible active LTS release. PostgreSQL is required for the API. Copy each app's `.env.example` to its local environment file and supply your own values. Keep secrets out of Git.

```powershell
cd backend
npm ci
npm run dev
```

In another terminal:

```powershell
cd frontend
npm ci
npm run dev
```

The development command assumes a migrated local database. For a fresh or existing database, run `npm run build` then `npm start` in `backend/`; startup applies pending migrations before opening the HTTP server. See [DEPLOYMENT.md](DEPLOYMENT.md) for the migration safety rules.

## Verify

```powershell
cd backend
npm run build
npm test
```

```powershell
cd frontend
npm run build
npm run lint
npm run test:catalog
```

The API provides `/api/v1/health` for process liveness and `/api/v1/ready` for database readiness. See [DEPLOYMENT.md](DEPLOYMENT.md) for release, monitoring, rollback and handover steps.

## Product and feature notes

- [Brand redesign phase 1](PHASE_1_REDESIGN.md)
- [Phase 6 admin panel](PHASE_6_ADMIN.md)
- [Phase 7 SEO](PHASE_7_SEO.md)
- [Storefront guide](frontend/README.md)
- CRM setup: the sibling `../crm/` folder in the local workspace, or the separate [crm-frontend repository](https://github.com/dataanalytics-afk/crm-frontend).

Customer authentication currently uses email and password; email OTP is not implemented. The imported legacy catalogue has 23 lubricant listings. Battery and tyre data and full old-site redirects still need verified source information.
