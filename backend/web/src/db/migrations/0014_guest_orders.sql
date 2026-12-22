ALTER TABLE orders ALTER COLUMN user_id DROP NOT NULL;
CREATE TABLE IF NOT EXISTS guest_order_access (
  order_id uuid PRIMARY KEY REFERENCES orders(id) ON DELETE CASCADE,
  email varchar(200) NOT NULL,
  token_hash varchar(64) NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);
