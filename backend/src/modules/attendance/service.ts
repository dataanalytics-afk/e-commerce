import { and, asc, desc, eq, gte, lt, sql, type SQL } from 'drizzle-orm';
import { attendanceDevices, attendancePeople, attendancePunches } from './schema.js';
import type { AttendanceConfig } from './config.js';
import type { Db } from './types.js';

const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h! * 60 + m!;
};
const hhmmOf = (ts: string) => ts.slice(11, 16);
// Dono timestamps ek hi (device) timezone ke hain, isliye UTC maanke diff lena safe hai
const asMs = (ts: string) => Date.parse(ts.replace(' ', 'T') + 'Z');

const fmt = (col: SQL | typeof attendancePunches.punchTime) =>
  sql<string>`to_char(${col}, 'YYYY-MM-DD HH24:MI:SS')`;

export function todayIn(tz: string, now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: tz }).format(now); // YYYY-MM-DD
}

function isWeekOff(date: string, cfg: AttendanceConfig) {
  return cfg.weekOff.includes(new Date(`${date}T00:00:00Z`).getUTCDay());
}

type Shift = { shiftStart?: string | null; shiftEnd?: string | null };

export function evaluate(person: Shift, first: string, last: string, count: number, cfg: AttendanceConfig) {
  const start = person.shiftStart || cfg.shiftStart;
  const end = person.shiftEnd || cfg.shiftEnd;
  const lateBy = toMin(hhmmOf(first)) - (toMin(start) + cfg.graceMinutes);
  const workedMinutes = count > 1 ? Math.round((asMs(last) - asMs(first)) / 60000) : 0;
  return {
    checkIn: first,
    checkOut: count > 1 ? last : null,
    punchCount: count,
    workedMinutes,
    workedHours: +(workedMinutes / 60).toFixed(2),
    late: lateBy > 0,
    lateByMinutes: Math.max(lateBy, 0),
    earlyLeave: count > 1 && toMin(hhmmOf(last)) < toMin(end),
    missingCheckout: count === 1,
  };
}

export function createAttendanceService(db: Db, cfg: AttendanceConfig) {
  const dayRange = (date: string) =>
    and(
      gte(attendancePunches.punchTime, sql`${date}::date`),
      lt(attendancePunches.punchTime, sql`${date}::date + interval '1 day'`),
    );

  return {
    // ---------- devices ----------
    listDevices: () => db.select().from(attendanceDevices).orderBy(desc(attendanceDevices.lastSeen)),
    renameDevice: (sn: string, alias: string | null) =>
      db.update(attendanceDevices).set({ alias }).where(eq(attendanceDevices.sn, sn)).returning(),

    // ---------- people ----------
    listPeople: () => db.select().from(attendancePeople).orderBy(asc(attendancePeople.name), asc(attendancePeople.pin)),
    createPerson: (v: typeof attendancePeople.$inferInsert) =>
      db.insert(attendancePeople).values(v).onConflictDoNothing().returning(),
    updatePerson: (pin: string, v: Partial<typeof attendancePeople.$inferInsert>) =>
      db.update(attendancePeople).set(v).where(eq(attendancePeople.pin, pin)).returning(),
    deactivatePerson: (pin: string) =>
      db.update(attendancePeople).set({ active: false }).where(eq(attendancePeople.pin, pin)).returning(),

    // ---------- punches ----------
    async listPunches(f: { from?: string; to?: string; pin?: string; limit: number }) {
      const where = and(
        f.from ? gte(attendancePunches.punchTime, sql`${f.from}::date`) : undefined,
        f.to ? lt(attendancePunches.punchTime, sql`${f.to}::date + interval '1 day'`) : undefined,
        f.pin ? eq(attendancePunches.pin, f.pin) : undefined,
      );
      return db
        .select({
          id: attendancePunches.id,
          pin: attendancePunches.pin,
          name: attendancePeople.name,
          punchTime: attendancePunches.punchTime,
          status: attendancePunches.status,
          verify: attendancePunches.verify,
          deviceSn: attendancePunches.deviceSn,
        })
        .from(attendancePunches)
        .leftJoin(attendancePeople, eq(attendancePeople.pin, attendancePunches.pin))
        .where(where)
        .orderBy(desc(attendancePunches.punchTime))
        .limit(f.limit);
    },

    addManualPunch: (v: { pin: string; punchTime: string; status: number }) =>
      db
        .insert(attendancePunches)
        .values({ ...v, verify: 0, deviceSn: 'MANUAL' })
        .onConflictDoNothing()
        .returning(),

    // ---------- reports ----------
    async daily(date: string) {
      const punched = await db
        .select({
          pin: attendancePunches.pin,
          first: fmt(sql`min(${attendancePunches.punchTime})`),
          last: fmt(sql`max(${attendancePunches.punchTime})`),
          count: sql<number>`count(*)::int`,
        })
        .from(attendancePunches)
        .where(dayRange(date))
        .groupBy(attendancePunches.pin);
      const byPin = new Map(punched.map((p) => [p.pin, p]));
      const people = await db
        .select()
        .from(attendancePeople)
        .where(eq(attendancePeople.active, true))
        .orderBy(asc(attendancePeople.name), asc(attendancePeople.pin));

      const rows = people.map((p) => {
        const x = byPin.get(p.pin);
        byPin.delete(p.pin);
        const base = { pin: p.pin, name: p.name, department: p.department, date };
        return x
          ? { ...base, status: 'present' as const, ...evaluate(p, x.first, x.last, x.count, cfg) }
          : { ...base, status: (isWeekOff(date, cfg) ? 'week_off' : 'absent') as 'week_off' | 'absent' };
      });
      for (const x of byPin.values())
        rows.push({
          pin: x.pin, name: null, department: null, date,
          status: 'present' as const, ...evaluate({}, x.first, x.last, x.count, cfg),
        } as (typeof rows)[number]);

      return {
        date,
        totals: {
          present: rows.filter((r) => r.status === 'present').length,
          absent: rows.filter((r) => r.status === 'absent').length,
          late: rows.filter((r) => 'late' in r && r.late).length,
        },
        rows,
      };
    },

    async monthly(month: string, pin?: string) {
      const start = `${month}-01`;
      const dayExpr = sql<string>`to_char(${attendancePunches.punchTime}, 'YYYY-MM-DD')`;
      const grouped = await db
        .select({
          pin: attendancePunches.pin,
          day: dayExpr,
          first: fmt(sql`min(${attendancePunches.punchTime})`),
          last: fmt(sql`max(${attendancePunches.punchTime})`),
          count: sql<number>`count(*)::int`,
        })
        .from(attendancePunches)
        .where(
          and(
            gte(attendancePunches.punchTime, sql`${start}::date`),
            lt(attendancePunches.punchTime, sql`${start}::date + interval '1 month'`),
            pin ? eq(attendancePunches.pin, pin) : undefined,
          ),
        )
        .groupBy(attendancePunches.pin, dayExpr);

      const people = await db
        .select()
        .from(attendancePeople)
        .where(and(eq(attendancePeople.active, true), pin ? eq(attendancePeople.pin, pin) : undefined));
      const personByPin = new Map(people.map((p) => [p.pin, p]));

      const [y, m] = month.split('-').map(Number);
      const daysInMonth = new Date(Date.UTC(y!, m!, 0)).getUTCDate();
      const today = todayIn(cfg.tz);
      const workingDays = Array.from({ length: daysInMonth }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`)
        .filter((d) => !isWeekOff(d, cfg) && d <= today);

      type Summary = {
        pin: string; name: string | null; department: string | null; unregistered?: boolean;
        workingDays: number; presentDays: number; absentDays: number; lateDays: number; totalHours: number;
        days: ({ date: string } & ReturnType<typeof evaluate>)[];
      };
      const out = new Map<string, Summary>();
      const ensure = (p: string): Summary => {
        let s = out.get(p);
        if (!s) {
          const person = personByPin.get(p);
          s = {
            pin: p, name: person?.name ?? null, department: person?.department ?? null,
            unregistered: person ? undefined : true,
            workingDays: workingDays.length, presentDays: 0, absentDays: 0, lateDays: 0, totalHours: 0, days: [],
          };
          out.set(p, s);
        }
        return s;
      };
      for (const p of people) ensure(p.pin);
      for (const g of grouped) {
        const s = ensure(g.pin);
        const ev = evaluate(personByPin.get(g.pin) ?? {}, g.first, g.last, g.count, cfg);
        s.days.push({ date: g.day, ...ev });
        s.presentDays++;
        if (ev.late) s.lateDays++;
        s.totalHours += ev.workedHours;
      }
      for (const s of out.values()) {
        s.days.sort((a, b) => a.date.localeCompare(b.date));
        s.totalHours = +s.totalHours.toFixed(2);
        s.absentDays = workingDays.filter((d) => !s.days.some((x) => x.date === d)).length;
      }
      return [...out.values()];
    },
  };
}

export type AttendanceService = ReturnType<typeof createAttendanceService>;
