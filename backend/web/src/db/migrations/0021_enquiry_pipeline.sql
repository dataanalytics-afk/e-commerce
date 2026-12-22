-- CRM pipeline: deal value (rupees) and a follow-up reminder per enquiry
ALTER TABLE "enquiries" ADD COLUMN IF NOT EXISTS "deal_value" integer;
ALTER TABLE "enquiries" ADD COLUMN IF NOT EXISTS "follow_up_at" timestamptz;
CREATE INDEX IF NOT EXISTS "enquiries_follow_up_at_idx" ON "enquiries" ("follow_up_at");
