ALTER TABLE "users" ADD COLUMN "user_type" text DEFAULT 'web' NOT NULL;

ALTER TABLE "users" ALTER COLUMN "email" DROP NOT NULL;
ALTER TABLE "users" ADD CONSTRAINT "users_user_type_check" CHECK ("user_type" IN ('web', 'crm'));
ALTER TABLE "users" ADD CONSTRAINT "users_web_email_required" CHECK ("user_type" <> 'web' OR "email" IS NOT NULL);

CREATE TABLE "employees" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "user_id" uuid NOT NULL UNIQUE REFERENCES "users"("id") ON DELETE CASCADE,
  "employee_code" varchar(64) NOT NULL UNIQUE,
  "created_at" timestamptz DEFAULT now() NOT NULL
);

UPDATE "users" AS u SET "user_type" = 'crm'
FROM "roles" AS r WHERE u."role_id" = r."id" AND r."name" <> 'customer';

INSERT INTO "employees" ("user_id", "employee_code")
SELECT u."id", 'legacy-' || replace(u."id"::text, '-', '')
FROM "users" AS u WHERE u."user_type" = 'crm';
