-- Attendance (ZKTeco ADMS) tables.
-- Idempotent: dobara chalane par error nahi aayega.
-- Ye `drizzle-kit generate` ke output ke barabar hai (schema: src/modules/attendance/schema.ts).

CREATE TABLE IF NOT EXISTS "attendance_devices" (
	"sn" text PRIMARY KEY NOT NULL,
	"alias" text,
	"ip" text,
	"last_seen" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "attendance_people" (
	"pin" text PRIMARY KEY NOT NULL,
	"name" text,
	"department" text,
	"shift_start" text,
	"shift_end" text,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "attendance_punches" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "attendance_punches_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"pin" text NOT NULL,
	"punch_time" timestamp NOT NULL,
	"status" smallint,
	"verify" smallint,
	"device_sn" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "attendance_punches_pin_time_device_uq" UNIQUE("pin","punch_time","device_sn")
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "attendance_punches_time_idx" ON "attendance_punches" USING btree ("punch_time");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "attendance_punches_pin_time_idx" ON "attendance_punches" USING btree ("pin","punch_time");
