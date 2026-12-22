# Oltimo API backends

`crm/` and `web/` are independently buildable and runnable layered backends. Each contains its own `src/app.ts`, `src/server.ts`, config, database pool, middleware, and modules. Both currently connect to the same PostgreSQL database. The common identity models and routes are copied into each backend so neither depends on the other's source tree. Use the **same `JWT_SECRET` and `DATABASE_URL`** in both deployments while accounts and data remain shared.

| Directory | Routes | Environment file | Start |
| --- | --- | --- | --- |
| `crm/` | auth, users, roles, MIS, sales, enquiries | `crm/.env` | `npm run start:crm` |
| `web/` | auth, users, roles, catalogue, orders, checkout, admin, enquiries | `web/.env` | `npm run start:web` |
| root `server.ts` | both apps on one port | both files | `npm start` |

Copy each service's `.env.example` to `.env`; set `DATABASE_URL`, `JWT_SECRET`, and its provider settings. For compatibility, either service falls back to the existing root `backend/.env` when its own `.env` does not exist; a service-specific `.env` takes precedence. In combined mode `PORT` is taken from the web configuration. If you run both standalone at the same time, set distinct `PORT` values. Host environment variables override service `.env` values.

Install and run from the root with `npm ci`, `npm run build`, `npm start`; or install from either service directory with `npm ci`, `npm run build`, `npm start`. For development use `npm run dev` in the desired directory (root = both). `/api/v1/health` and `/api/v1/ready` remain available. The root combined server starts both schedulers once.

**Shared database migration ownership:** Only the web backend owns the complete migration history and the shared users/roles seed. `npm start` at the root or in `web/` applies those migrations before serving requests. Run web migrations **before** starting a separately hosted CRM (`npm run db:migrate` from the root, or `npm run db:migrate` in `web/`). CRM startup deliberately does not replay the shared migration sequence. Do not give both deployments independent migration writers until the database and identity schema have been separated.

The two backends are separable for hosting, but database and identity are not yet independent. Shared account tokens require matching secrets. Any future split of database ownership will need an explicit migration of users, roles, foreign keys, and historical migrations.
