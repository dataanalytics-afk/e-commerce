-- Admin-editable MIS settings (km rate, schedule hours)
CREATE TABLE IF NOT EXISTS "mis_settings" (
  "key" varchar(60) PRIMARY KEY NOT NULL,
  "value" jsonb NOT NULL,
  "updated_by" uuid REFERENCES "users"("id") ON DELETE SET NULL,
  "updated_at" timestamptz DEFAULT now() NOT NULL
);
