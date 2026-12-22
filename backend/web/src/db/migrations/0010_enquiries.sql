-- Website enquiries (bulk, dealership, white label, export) handled in the CRM
CREATE TABLE IF NOT EXISTS "enquiries" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "type" varchar(20) NOT NULL,
  "name" varchar(120) NOT NULL,
  "company" varchar(160),
  "phone" varchar(20) NOT NULL,
  "email" varchar(200),
  "city" varchar(100),
  "product" varchar(200),
  "quantity" varchar(100),
  "message" text,
  "source" varchar(60),
  "status" varchar(20) DEFAULT 'new' NOT NULL,
  "notes" text,
  "repeat_count" integer DEFAULT 0 NOT NULL,
  "handled_by" uuid REFERENCES "users"("id") ON DELETE SET NULL,
  "created_at" timestamptz DEFAULT now() NOT NULL,
  "updated_at" timestamptz DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS "enquiries_created_at_idx" ON "enquiries" ("created_at");
CREATE INDEX IF NOT EXISTS "enquiries_status_idx" ON "enquiries" ("status");
