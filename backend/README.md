# Oltimo API

The Express API serves the storefront and CRM. Run `npm ci`, configure `.env` from `.env.example`, then use `npm run dev` locally or `npm run build` followed by `npm start` for production. `npm start` applies pending migrations before opening the HTTP server. `npm run dev` does not auto-migrate.

`GET /api/v1/health` checks process liveness. `GET /api/v1/ready` checks PostgreSQL and returns 503 when the database is unavailable. Both responses are uncached. Use the readiness path for Render's HTTP health check. See the repository's [deployment runbook](../DEPLOYMENT.md) for migration, release and rollback steps.

## Keep the Render service awake

On Render, the backend uses the `RENDER_EXTERNAL_URL` environment variable
provided by Render to ping its own `/api/v1/health` endpoint every five
minutes. No VPS or manual timer setup is needed. The repository's GitHub
Actions workflow also pings `/api/v1/ready` on a schedule as an external
fallback.

The in-process timer only runs while the service is running; it cannot restart
a stopped process. Scheduled GitHub Actions runs are best-effort and may be
delayed. Neither approach guarantees uninterrupted availability; Render's
paid always-on instance is the reliable option when continuous availability
is required.
