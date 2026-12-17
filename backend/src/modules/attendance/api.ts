import express, { Router, type ErrorRequestHandler, type RequestHandler } from 'express';
import { timingSafeEqual } from 'node:crypto';
import { z, ZodError } from 'zod';
import type { AttendanceService } from './service.js';
import { todayIn } from './service.js';
import type { AttendanceConfig } from './config.js';

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'YYYY-MM-DD expected');
const month = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'YYYY-MM expected');
const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'HH:MM expected');
const pin = z.string().trim().min(1).max(32);

const personCreate = z.object({
  pin,
  name: z.string().trim().max(120).nullish(),
  department: z.string().trim().max(120).nullish(),
  shiftStart: hhmm.nullish(),
  shiftEnd: hhmm.nullish(),
});
const personUpdate = personCreate.omit({ pin: true }).extend({ active: z.boolean().optional() }).partial();
const punchQuery = z.object({
  from: date.optional(),
  to: date.optional(),
  pin: pin.optional(),
  limit: z.coerce.number().int().min(1).max(5000).default(500),
});
const manualBody = z.object({
  pin,
  punchTime: z.string().regex(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/, 'YYYY-MM-DD HH:MM:SS expected'),
  status: z.number().int().min(0).max(9).default(0),
});

/** Default auth: header `x-api-key`. Key set nahi hai to band (fail closed). */
export function apiKeyAuth(key: string | undefined): RequestHandler {
  return (req, res, next) => {
    if (!key) return void res.status(503).json({ error: 'ATTENDANCE_API_KEY not configured' });
    const given = Buffer.from(String(req.headers['x-api-key'] ?? ''));
    const want = Buffer.from(key);
    if (given.length === want.length && timingSafeEqual(given, want)) return next();
    res.status(401).json({ error: 'Invalid or missing x-api-key' });
  };
}

export function createAttendanceApiRouter(
  svc: AttendanceService,
  cfg: AttendanceConfig,
  auth: RequestHandler,
): Router {
  const r = Router();
  r.use(auth);
  r.use(express.json({ limit: '100kb' }));

  r.get('/devices', async (_req, res) => void res.json(await svc.listDevices()));
  r.patch('/devices/:sn', async (req, res) => {
    const { alias } = z.object({ alias: z.string().trim().max(80).nullable() }).parse(req.body);
    const [row] = await svc.renameDevice(String(req.params.sn), alias);
    row ? res.json(row) : res.status(404).json({ error: 'Device not found' });
  });

  r.get('/people', async (_req, res) => void res.json(await svc.listPeople()));
  r.post('/people', async (req, res) => {
    const [row] = await svc.createPerson(personCreate.parse(req.body));
    row ? res.status(201).json(row) : res.status(409).json({ error: 'PIN already exists' });
  });
  r.patch('/people/:pin', async (req, res) => {
    const body = personUpdate.parse(req.body);
    if (!Object.keys(body).length) return void res.status(400).json({ error: 'Nothing to update' });
    const [row] = await svc.updatePerson(String(req.params.pin), body);
    row ? res.json(row) : res.status(404).json({ error: 'Not found' });
  });
  r.delete('/people/:pin', async (req, res) => {
    const [row] = await svc.deactivatePerson(String(req.params.pin)); // soft delete, punches safe
    row ? res.json(row) : res.status(404).json({ error: 'Not found' });
  });

  r.get('/punches', async (req, res) => void res.json(await svc.listPunches(punchQuery.parse(req.query))));
  r.post('/punches/manual', async (req, res) => {
    const [row] = await svc.addManualPunch(manualBody.parse(req.body));
    row ? res.status(201).json(row) : res.status(409).json({ error: 'Punch already exists' });
  });

  r.get('/daily', async (req, res) => {
    const d = z.object({ date: date.default(() => todayIn(cfg.tz)) }).parse(req.query).date;
    res.json(await svc.daily(d));
  });
  r.get('/monthly', async (req, res) => {
    const q = z.object({ month, pin: pin.optional() }).parse(req.query);
    res.json(await svc.monthly(q.month, q.pin));
  });
  r.get('/export', async (req, res) => {
    const q = z.object({ month, pin: pin.optional() }).parse(req.query);
    const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const lines = ['PIN,Name,Working Days,Present,Absent,Late Days,Total Hours'];
    for (const s of await svc.monthly(q.month, q.pin))
      lines.push([s.pin, esc(s.name), s.workingDays, s.presentDays, s.absentDays, s.lateDays, s.totalHours].join(','));
    res.type('text/csv').attachment(`attendance-${q.month}.csv`).send(lines.join('\n'));
  });

  const onError: ErrorRequestHandler = (err, _req, res, next) => {
    if (err instanceof ZodError)
      return void res.status(400).json({ error: 'Validation failed', issues: err.issues });
    next(err);
  };
  r.use(onError);
  return r;
}
