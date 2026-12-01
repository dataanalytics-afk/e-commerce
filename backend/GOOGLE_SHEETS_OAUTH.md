# Connect Mittal Sales and Industrial Ajay without a service account key

The CRM backend supports Google OAuth for the Workspace account that can open both spreadsheets. The integration reads sheets only; it does not write to them.

## Google Cloud

1. Select the Google Cloud project used for the CRM. Enable the Google Sheets API.
2. In Google Auth Platform, configure the app. For an Oltimo Workspace-only app, use **Internal** audience when available. Add the `https://www.googleapis.com/auth/spreadsheets.readonly` scope.
3. Create an OAuth client of type **Web application**. No authorised JavaScript origin is needed.
4. Set the authorised redirect URI to exactly `https://e-commerce-i9co.onrender.com/api/v1/sales/google/callback` if that is the deployed backend URL. For a different backend host, replace only the origin and keep `/api/v1/sales/google/callback`.
5. Copy the OAuth **client ID** and **client secret**. These are not the service account email or private key.

## Backend environment (Render)

Set these on the **backend** service, not the frontend or CRM deployment:

```dotenv
GOOGLE_OAUTH_CLIENT_ID=...
GOOGLE_OAUTH_CLIENT_SECRET=...
GOOGLE_OAUTH_REDIRECT_URI=https://e-commerce-i9co.onrender.com/api/v1/sales/google/callback
GOOGLE_OAUTH_ALLOWED_EMAIL=data.analytics@oltimo.co.in
```

Keep the existing Mittal and Industrial spreadsheet IDs, or use the defaults in `src/config/env.ts`. Keep the OAuth client secret in Render Environment; do not commit it. Keep `JWT_SECRET` stable because the stored refresh token is encrypted with a key derived from it.

Deploy the backend and CRM. Backend startup automatically applies `0022_google_sheets_oauth.sql` before serving requests.

## Connect

1. Sign into the CRM as an admin with `sales:read` and `mis:settings`.
2. Open **Settings → Google Sheets → Connect Google Sheets**.
3. Sign into Google as `data.analytics@oltimo.co.in` and approve read-only Sheets access.
4. Close the success tab, refresh CRM Settings, then open **Mittal sales** and **Industrial Ajay**. Their existing Refresh buttons force a sheet read.

The consent callback accepts a single-use state that expires after ten minutes. The refresh token is encrypted in PostgreSQL and never sent to the browser. Local and production redirects keep separate connections even if they use the same database. Connect once in each environment. If the Google account revokes consent, reconnect from Settings. The integration does not require the service account created earlier; that account can be left without a key.

Mittal Sales totals use only the configured `pending order new` worksheet tab. The CRM also lets users view the other worksheet tabs as read-only tables without adding them to sales figures. Industrial Ajay lists its permitted tabs and calculates totals for the currently selected tab.
