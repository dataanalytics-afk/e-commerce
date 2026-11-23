-- MIS approvals: approved day per employee + its visits
-- (replace the "Employee Summary" and "Visit Details" sheets)

CREATE TABLE IF NOT EXISTS "mis_daily_summary" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "work_date" date NOT NULL,
  "employee_key" varchar(200) NOT NULL,
  "employee_name" varchar(200) NOT NULL,
  "employee_iden" varchar(50),
  "phone" varchar(30),
  "total_visits" integer DEFAULT 0 NOT NULL,
  "completed_visits" integer DEFAULT 0 NOT NULL,
  "distance_m" integer DEFAULT 0 NOT NULL,
  "amount_paise" integer DEFAULT 0 NOT NULL,
  "working_hours_x10" integer DEFAULT 0 NOT NULL,
  "avg_rating_x10" integer DEFAULT 0 NOT NULL,
  "first_in" varchar(20),
  "last_out" varchar(20),
  "check_in_address" text,
  "check_out_address" text,
  "approved_by" uuid REFERENCES "users"("id") ON DELETE SET NULL,
  "approved_at" timestamptz DEFAULT now() NOT NULL,
  CONSTRAINT "mis_daily_summary_date_employee_unique" UNIQUE ("work_date", "employee_key")
);
CREATE INDEX IF NOT EXISTS "mis_daily_summary_work_date_idx" ON "mis_daily_summary" ("work_date");

CREATE TABLE IF NOT EXISTS "mis_visit_details" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "work_date" date NOT NULL,
  "employee_key" varchar(200) NOT NULL,
  "employee_name" varchar(200) NOT NULL,
  "serial_no" integer NOT NULL,
  "customer_name" varchar(300),
  "customer_iden" varchar(100),
  "customer_mobile" varchar(30),
  "visit_type" varchar(200),
  "status" varchar(40),
  "start_time" timestamptz,
  "end_time" timestamptz,
  "duration_min" integer DEFAULT 0 NOT NULL,
  "accuracy" varchar(20),
  "rating" varchar(10),
  "remarks" text,
  "address" text
);
CREATE INDEX IF NOT EXISTS "mis_visit_details_date_employee_idx" ON "mis_visit_details" ("work_date", "employee_key");
