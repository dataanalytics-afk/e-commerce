# Backend

## Keep the Render service awake

The repository's GitHub Actions workflow pings the Render backend's
`/api/v1/health` endpoint every five minutes. The backend URL is configured in
the workflow. It can also be run manually from the **Actions** tab.

Scheduled GitHub Actions runs are best-effort and may be delayed, so this does
not guarantee uninterrupted availability. Render's paid always-on instance is
the reliable option when continuous availability is required.