-- Keep run-once markers separate from short-lived CRM job history.
CREATE TABLE IF NOT EXISTS "mis_job_claims" (
  "job" varchar(50) NOT NULL,
  "slot" varchar(60) NOT NULL,
  "created_at" timestamptz DEFAULT now() NOT NULL,
  CONSTRAINT "mis_job_claims_pkey" PRIMARY KEY ("job", "slot")
);
CREATE INDEX IF NOT EXISTS "mis_job_claims_created_at_idx" ON "mis_job_claims" ("created_at");
-- Existing runs already claimed their slots before this table existed.
INSERT INTO "mis_job_claims" ("job", "slot", "created_at")
SELECT "job", "slot", "started_at" FROM "mis_job_runs"
ON CONFLICT DO NOTHING;
