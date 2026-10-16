# Backend

## Keep the Render service awake

The repository's GitHub Actions workflow pings `/api/v1/health` every five
minutes. Configure the repository variable `RENDER_BACKEND_URL` with the
backend's Render base URL (for example, `https://your-service.onrender.com`,
without an API path) under **Settings → Secrets and variables → Actions →
Variables**. The workflow can also be run manually from the **Actions** tab.

Scheduled GitHub Actions runs are best-effort and may be delayed, so this does
not guarantee uninterrupted availability. Render's paid always-on instance is
the reliable option when continuous availability is required.