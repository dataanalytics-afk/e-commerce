import {
  bigint,
  boolean,
  index,
  pgTable,
  smallint,
  text,
  timestamp,
  unique,
} from 'drizzle-orm/pg-core';

/** Biometric machines jo ADMS se connect hoti hain (serial number se pehchaan). */
export const attendanceDevices = pgTable('attendance_devices', {
  sn: text('sn').primaryKey(),
  alias: text('alias'),
  ip: text('ip'),
  lastSeen: timestamp('last_seen', { withTimezone: true }).notNull().defaultNow(),
});

/** Machine par enrolled log. `pin` = machine ka User ID. */
export const attendancePeople = pgTable('attendance_people', {
  pin: text('pin').primaryKey(),
  name: text('name'),
  department: text('department'),
  shiftStart: text('shift_start'), // 'HH:MM' (optional, default env se)
  shiftEnd: text('shift_end'),
  active: boolean('active').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

/**
 * Raw punches. `punch_time` jaan-boojhkar timezone ke bina hai:
 * machine ka local time jaisa aata hai waisa hi save hota hai.
 */
export const attendancePunches = pgTable(
  'attendance_punches',
  {
    id: bigint('id', { mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
    pin: text('pin').notNull(),
    punchTime: timestamp('punch_time', { mode: 'string' }).notNull(),
    status: smallint('status'), // 0 in, 1 out, ...
    verify: smallint('verify'), // 1 finger, 15 face, 4 card, ...
    deviceSn: text('device_sn').notNull().default(''),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    unique('attendance_punches_pin_time_device_uq').on(t.pin, t.punchTime, t.deviceSn),
    index('attendance_punches_time_idx').on(t.punchTime),
    index('attendance_punches_pin_time_idx').on(t.pin, t.punchTime),
  ],
);

export type AttendanceDevice = typeof attendanceDevices.$inferSelect;
export type AttendancePerson = typeof attendancePeople.$inferSelect;
export type AttendancePunch = typeof attendancePunches.$inferSelect;
