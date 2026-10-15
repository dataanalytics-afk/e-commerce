CREATE TABLE IF NOT EXISTS "addresses" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "label" varchar(50) DEFAULT 'Home',
  "full_name" varchar(200) NOT NULL,
  "phone" varchar(20) NOT NULL,
  "line1" text NOT NULL,
  "line2" text,
  "city" varchar(100),
  "state" varchar(100),
  "pincode" varchar(20),
  "is_default" boolean DEFAULT false NOT NULL,
  "created_at" timestamptz DEFAULT now() NOT NULL,
  "updated_at" timestamptz DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS "addresses_user_id_idx" ON "addresses" ("user_id");