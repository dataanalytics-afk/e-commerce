# Backend

## Keep the Render service awake

On Render, the backend uses the `RENDER_EXTERNAL_URL` environment variable
provided by Render to ping its own `/api/v1/health` endpoint every five
minutes. No VPS or manual timer setup is needed. The repository's GitHub
Actions workflow also pings this endpoint on a schedule as an external
fallback.

The in-process timer only runs while the service is running; it cannot restart
a stopped process. Scheduled GitHub Actions runs are best-effort and may be
delayed. Neither approach guarantees uninterrupted availability; Render's
paid always-on instance is the reliable option when continuous availability
is required.