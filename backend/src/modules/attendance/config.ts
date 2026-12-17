import { z } from 'zod';

const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'HH:MM expected');

const envSchema = z.object({
  ATTENDANCE_SHIFT_START: hhmm.default('09:30'),
  ATTENDANCE_SHIFT_END: hhmm.default('18:00'),
  ATTENDANCE_GRACE_MINUTES: z.coerce.number().int().min(0).default(10),
  /** 0=Sunday ... 6=Saturday, comma separated */
  ATTENDANCE_WEEK_OFF: z.string().default('0'),
  ATTENDANCE_TZ: z.string().default('Asia/Kolkata'),
  /** Comma separated machine serial numbers. Khali = koi bhi device allowed (sirf trusted LAN mein). */
  ATTENDANCE_ALLOWED_SNS: z.string().default(''),
  /** Machine ke "Server Port" se match hona chahiye */
  ATTENDANCE_ADMS_PORT: z.coerce.number().int().default(8081),
  /** Default auth (x-api-key). Apna auth middleware doge to zaroori nahi */
  ATTENDANCE_API_KEY: z.string().optional(),
});

export type AttendanceConfig = {
  shiftStart: string;
  shiftEnd: string;
  graceMinutes: number;
  weekOff: number[];
  tz: string;
  allowedSns: string[];
  admsPort: number;
  apiKey?: string;
};

export function getConfig(env: NodeJS.ProcessEnv = process.env): AttendanceConfig {
  const e = envSchema.parse(env);
  return {
    shiftStart: e.ATTENDANCE_SHIFT_START,
    shiftEnd: e.ATTENDANCE_SHIFT_END,
    graceMinutes: e.ATTENDANCE_GRACE_MINUTES,
    weekOff: e.ATTENDANCE_WEEK_OFF.split(',').map((s) => s.trim()).filter(Boolean).map(Number),
    tz: e.ATTENDANCE_TZ,
    allowedSns: e.ATTENDANCE_ALLOWED_SNS.split(',').map((s) => s.trim()).filter(Boolean),
    admsPort: e.ATTENDANCE_ADMS_PORT,
    apiKey: e.ATTENDANCE_API_KEY,
  };
}
