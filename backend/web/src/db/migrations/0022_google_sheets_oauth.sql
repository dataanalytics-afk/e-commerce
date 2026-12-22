CREATE TABLE IF NOT EXISTS google_sheets_oauth (
  id integer PRIMARY KEY CHECK (id = 1),
  encrypted_refresh_token text NOT NULL,
  connected_email text NOT NULL,
  connected_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS google_sheets_oauth_state (
  nonce_hash text PRIMARY KEY,
  expires_at timestamptz NOT NULL,
  created_by uuid REFERENCES users(id) ON DELETE SET NULL
);
