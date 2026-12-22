-- MIS module: attendance, expense matrix and job log (replaces the Apps Script sheets)

CREATE TABLE IF NOT EXISTS "mis_attendance" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "work_date" date NOT NULL,
  "employee_key" varchar(200) NOT NULL,
  "employee_name" varchar(200) NOT NULL,
  "team" varchar(100),
  "work_location" text,
  "in_time" varchar(20),
  "in_source" varchar(20),
  "out_time" varchar(20),
  "out_source" varchar(20),
  "status" varchar(30) DEFAULT 'Pending' NOT NULL,
  "status_source" varchar(10) DEFAULT 'auto' NOT NULL,
  "remarks" text,
  "updated_by" uuid REFERENCES "users"("id") ON DELETE SET NULL,
  "created_at" timestamptz DEFAULT now() NOT NULL,
  "updated_at" timestamptz DEFAULT now() NOT NULL,
  CONSTRAINT "mis_attendance_date_employee_unique" UNIQUE ("work_date", "employee_key")
);
CREATE INDEX IF NOT EXISTS "mis_attendance_work_date_idx" ON "mis_attendance" ("work_date");

CREATE TABLE IF NOT EXISTS "mis_expense" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "work_date" date NOT NULL,
  "employee_key" varchar(200) NOT NULL,
  "employee_name" varchar(200) NOT NULL,
  "kind" varchar(10) DEFAULT 'entry' NOT NULL,
  "distance_m" integer DEFAULT 0 NOT NULL,
  "amount_paise" integer DEFAULT 0 NOT NULL,
  "visits" integer DEFAULT 0 NOT NULL,
  "time_range" varchar(60),
  "source" varchar(10) DEFAULT 'auto' NOT NULL,
  "updated_by" uuid REFERENCES "users"("id") ON DELETE SET NULL,
  "created_at" timestamptz DEFAULT now() NOT NULL,
  "updated_at" timestamptz DEFAULT now() NOT NULL,
  CONSTRAINT "mis_expense_date_employee_unique" UNIQUE ("work_date", "employee_key")
);
CREATE INDEX IF NOT EXISTS "mis_expense_work_date_idx" ON "mis_expense" ("work_date");

CREATE TABLE IF NOT EXISTS "mis_job_runs" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "job" varchar(50) NOT NULL,
  "slot" varchar(60) NOT NULL,
  "status" varchar(20) NOT NULL,
  "detail" jsonb,
  "started_at" timestamptz DEFAULT now() NOT NULL,
  "finished_at" timestamptz,
  CONSTRAINT "mis_job_runs_job_slot_unique" UNIQUE ("job", "slot")
);
CREATE INDEX IF NOT EXISTS "mis_job_runs_started_at_idx" ON "mis_job_runs" ("started_at");
