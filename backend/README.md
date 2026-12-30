# Oltimo backend

Two Express services share one PostgreSQL database and identity schema. `web/` serves the storefront; `crm/` serves the staff dashboard. The root `server.ts` mounts both on a single port (CRM namespace first). Each service can also run alone; **separate processes do not mean separate databases**.

| Mode | Command from `backend/` | API paths | Default port |
| --- | --- | --- | --- |
| Combined | `npm run dev` or `npm start` | `/api/v1/*` (web), `/api/v1/crm/*` (CRM) | web `PORT`, 5000 |
| Web only | `npm run dev:web` or `npm run start:web` | `/api/v1/*` | web `PORT`, 5000 |
| CRM only | `npm run dev:crm` or `npm run start:crm` | `/api/v1/crm/*` (also CRM legacy `/api/v1/mis`, `/api/v1/sales`, etc.) | CRM `PORT`, 5000 |

Both expose `GET /api/v1/health` (process) and `GET /api/v1/ready` (database query). The web app also runs an orders scheduler; the CRM app runs MIS scheduling when enabled. The combined server starts each scheduler once per process.

## Install and run (PowerShell)

Use Node.js with npm (active LTS, Node 20.9+ for the Next.js frontends) and a reachable PostgreSQL database. The three package trees are **not** npm workspaces. From `backend/`:

```powershell
npm ci
npm --prefix web ci
npm --prefix crm ci
Copy-Item web/.env.example web/.env
Copy-Item crm/.env.example crm/.env
# Edit both .env files with your own database URL and secrets.
npm run db:migrate
npm run dev
```

`npm run dev` runs web migrations again before the combined watcher. For a production-like start use `npm run build` then `npm start`: the root start migrates via the web build before listening. In separate deployments run `npm run build` and `npm run start:web` for web, and `npm run build` and `npm run start:crm` for CRM; run web migrations **before** CRM starts. Alternatively, from inside each service, `npm ci`, `npm run build`, `npm start`; the web service start migrates, the CRM service start does not. `npm run dev:crm` migrates through web first; running `npm run dev` directly inside `crm/` does not. Set different `PORT` values if standalone services run concurrently, and point each frontend at its corresponding port. Web standalone does **not** host `/api/v1/crm/*`.

## Configuration

Copy `web/.env.example` and `crm/.env.example` to the matching `.env` files. Config loads a service-specific file if present, otherwise falls back to `backend/.env`; host process environment variables override file values. It does not merge the root file with a present service file. Combined mode requires matching `DATABASE_URL` and `JWT_SECRET` in both services or refuses to start; use the same values for separate services too while they share identity and storage. `JWT_SECRET` must be at least 32 characters. Set `CORS_ORIGIN` to a comma-separated list of the exact frontend origins (locally `http://localhost:3000,http://localhost:3001`) for **both** APIs. Keep all secrets out of source control.

Minimum example values (replace placeholders with real, private values; these are not working credentials):

```dotenv
DATABASE_URL=postgresql://app_user:replace-me@localhost:5432/oltimo
JWT_SECRET=replace-with-a-random-secret-at-least-32-characters-long
CORS_ORIGIN=http://localhost:3000,http://localhost:3001
PORT=5000
```

`web/` additionally requires `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` and `CLOUDINARY_API_SECRET` at config validation time; configure a real account for uploads. The CRM service permits these to be blank. Provider-backed features need their own credentials: Razorpay for payments, Shiprocket for shipping, Trackolap (`TRACKOLAP_API_KEY`, `TRACKOLAP_CID`) for MIS sync, and SMTP or Brevo for email. Sheets use read-only Google OAuth or a service account; see [Google Sheets OAuth](GOOGLE_SHEETS_OAUTH.md). An unset optional provider is not a working integration. See the `.env.example` files and `web/src/config/env.ts` / `crm/src/config/env.ts` for supported keys; never paste live credentials into documentation.

## Database ownership and auth

**Only `web/` owns the shared SQL migrations and roles/users seed.** From `backend/`, run `npm run db:migrate` (builds both services, then runs web's migration runner), or run `npm run db:migrate` inside `web/`. Root `npm start` and web `npm start` apply pending migrations before accepting requests; CRM start deliberately does not. Back up the database before a release and migrate it before separately deploying the updated CRM. The migration runner permits LF/CRLF line-ending differences in recorded SQL, not SQL edits or other whitespace changes. Do not bypass checksum failures by editing recorded checksums. `npm run db:seed` invokes the web seed; it is separate from migration, and creating a web admin requires `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` (12+ characters) in the process environment. Do not mistake it for a CRM employee bootstrap.

Web auth is `/api/v1/auth` with **email + password**; self-registration creates a web customer. CRM auth is `/api/v1/crm/auth` with **employee ID + password**, and there is no CRM public registration route. Both services enforce `user_type` on login/token refresh. Access to actions is checked by role permissions, not just by which screen a user can open. Shared database and JWT secret do **not** grant web users CRM access. The CRM also mounts legacy unprefixed routes when standalone; use the namespaced routes to avoid collisions in combined mode.

### Existing staff and administrator recovery

Migration 0025 adds `users.user_type` and linked `employees` with unique `employee_code` (and 0027 extends profiles). Existing non-customer staff initially get `legacy-` plus their user UUID without hyphens. Migration 0028 renames generated CRM admin IDs to `ADMIN-001`, `ADMIN-002`, etc. (ordered by user ID); manually assigned IDs remain. Migration 0029 assigns **Pakhi HR** the `hr` role only when exactly one CRM employee has that name, without changing her ID; her refresh sessions are revoked. Migration 0030 assigns the CRM **Super Admin** ID `admin001` if applicable and safe; it can move `admin001` from Pakhi HR to an `HR-` ID, but does **not** change passwords. Do not assume a particular ID before checking the database. Migration 0026 creates separate web admin accounts for existing admin emails/passwords; correct their generated placeholder phone numbers and change passwords after migration.

To find current CRM admin employee IDs in PostgreSQL:

```sql
SELECT e.employee_code FROM employees e
JOIN users u ON u.id = e.user_id
JOIN roles r ON r.id = u.role_id
WHERE u.user_type = 'crm' AND r.name = 'admin';
```

After migrations, from `backend/`, run `npm run crm:admin:reset` to reset the sole CRM admin's password. It prints the employee ID and a newly generated password **once**, revoking refresh sessions. With multiple admins it lists IDs and changes nothing until you choose one, e.g. `npm run crm:admin:reset -- ADMIN-001`. To select an admin and set a specific employee ID and hidden temporary password without putting that password in shell history, use an interactive terminal:

```powershell
npm run crm:admin:reset -- ADMIN-001 --set-code admin001 --password-prompt
```

Omit the existing ID if there is only one admin; replace the example IDs with IDs actually present. Changing an ID requires `--password-prompt`. Never log or share the printed password; the old hash cannot be reversed. After signing in, CRM administrators can change their own password in **My profile** (current password required; sessions revoked). Web administrators sign in with email on the storefront, not with CRM employee IDs.

## MIS scheduling and external services

Configure Trackolap credentials on the **CRM backend**. `MIS_SCHEDULER_ENABLED=true` runs a tick at startup and every five minutes while the process stays up; enable it on only one running instance. Alternatively set a long random `CRON_SECRET` and call `POST /api/v1/crm/mis/cron/tick` (or CRM's legacy `/api/v1/mis/cron/tick`) with `X-Cron-Secret` around every 15 minutes. The [commerce GitHub Actions workflow](../.github/workflows/mis-cron.yml) uses the legacy path and requires repository secrets `MIS_CRON_URL` (full endpoint URL) and `MIS_CRON_SECRET` (same value as backend `CRON_SECRET`). A missing secret disables the endpoint (404); invalid secret returns 401; missing Trackolap credentials return 503. The endpoint accepts no user token, so protect the secret. On a sleeping host, external ticks can wake the API; scheduler execution still depends on the host staying up long enough for jobs to finish.

All slots use `MIS_TIMEZONE` (default `Asia/Kolkata`), not the host timezone; Settings can change their hours. Defaults: hourly Trackolap attendance/expense sync 09:00–20:59, close today at 21:00 (absent to Leave, optional auto-approval), recheck yesterday and send daily MIS email at 08:00, and email previous week's expense/weekly reports Monday 09:00. A late tick catches close until midnight, morning until close hour, and weekly through Tuesday; missed hourly hours are not replayed. Slots are claimed in the database to avoid rerunning across restarts/instances; check **Sync & jobs** for results and missing days. Failed scheduled runs can alert configured email recipients. CRM manual edits survive sync. Historical Trackolap backfill is available under **Sync & jobs → Load history** (up to 92 days per run); provider retention limits how far back data exists. Configure recipients, email provider, auto-approval and schedule in CRM Settings before relying on reports.

## Request logs and backend wake-ups

Morgan logs `incoming METHOD /path` as soon as each HTTP request arrives and `completed METHOD /path STATUS DURATION ms` when it finishes, including `/api/v1/health` and `/api/v1/ready`. Logs go through Winston to the server console (and local development log files). Query parameters, headers, and bodies are intentionally excluded to avoid leaking tokens. A request that never reaches this server cannot appear in its logs; compare browser/network and proxy logs when diagnosing missing requests.

The [keep-awake GitHub Actions workflow](../.github/workflows/keep-render-backend-awake.yml) is scheduled at five-minute offsets, retries readiness checks after cold starts, and can be manually dispatched. Set `BACKEND_READY_URL` (Actions variable) if the default Render URL changes. Check Actions run history: GitHub may delay or skip scheduled jobs, so this is not a guaranteed five-minute monitor. The backend calls its own `http://127.0.0.1:<PORT>/api/v1/health` every 2.5 minutes after each completed attempt, in both development and production; no keep-alive environment variable is needed. After deployment, check for `[keep-alive] recursive health ping enabled (2.5-minute delay)` at startup and `[keep-alive] GET /api/v1/health -> 200` after the first interval. A sleeping process cannot wake itself, and a localhost request does not keep a suspended Render instance awake. The external GitHub Actions workflow is still needed to wake a sleeping instance, and scheduled runs are not guaranteed to occur on time. `MIS_SCHEDULER_ENABLED` controls a separate five-minute MIS tick and does not ping the hosting service.

## Checks and deployment notes

```powershell
npm run typecheck
npm test
npm run build
# Or: npm run ci (typecheck + tests)
```

For service-specific checks use `npm --prefix web run ci` and `npm --prefix crm run ci`. Keep deployment env values aligned, migrate once via web, run readiness checks after deployment and verify both frontends' API URLs and CORS origins. `npm run build` compiles both service trees; root `npm start` executes `server.ts` via `tsx` and therefore requires root runtime dependencies including `tsx`. Deploying the compiled services separately uses each service's `dist/server.js`. For failures: `ready` 503 means check PostgreSQL connectivity and migrations; combined-mode secret mismatch means align both files; 401 on CRM login means use employee ID rather than web email; missing MIS data means verify Trackolap configuration and inspect Sync & jobs; cron 404/401/503 have the configuration causes above.
