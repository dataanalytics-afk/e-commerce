CREATE TABLE IF NOT EXISTS google_sheets_oauth_connections (
  connection_id text PRIMARY KEY,
  encrypted_refresh_token text NOT NULL,
  connected_email text NOT NULL,
  connected_at timestamptz NOT NULL DEFAULT now()
);
