import express, { Router } from 'express';
import { sql } from 'drizzle-orm';
import { attendanceDevices, attendancePeople, attendancePunches } from './schema.js';
import type { AttendanceConfig } from './config.js';
import type { Db } from './types.js';

const TS_RE = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/;
const SN_RE = /^[A-Za-z0-9_-]{3,64}$/;

export type ParsedPunch = { pin: string; punchTime: string; status: number; verify: number };

/** ATTLOG body: har line `PIN \t Time \t Status \t Verify \t WorkCode ...` */
export function parseAttlog(body: string): ParsedPunch[] {
  const out: ParsedPunch[] = [];
  for (const line of body.split(/\r?\n/)) {
    if (!line.trim()) continue;
    const [pin, time, status, verify] = line.split('\t');
    if (!pin || !time || !TS_RE.test(time.trim())) continue;
    out.push({
      pin: pin.trim(),
      punchTime: time.trim(),
      status: Number.parseInt(status ?? '0', 10) || 0,
      verify: Number.parseInt(verify ?? '0', 10) || 0,
    });
  }
  return out;
}

/** OPERLOG body mein `USER PIN=1\tName=Rahul\t...` lines se naam nikalo */
export function parseOperlogUsers(body: string): { pin: string; name: string }[] {
  const out: { pin: string; name: string }[] = [];
  for (const line of body.split(/\r?\n/)) {
    if (!line.startsWith('USER ')) continue;
    const fields: Record<string, string> = {};
    for (const kv of line.slice(5).split('\t')) {
      const i = kv.indexOf('=');
      if (i > 0) fields[kv.slice(0, i).trim()] = kv.slice(i + 1).trim();
    }
    if (fields.PIN) out.push({ pin: fields.PIN, name: fields.Name ?? '' });
  }
  return out;
}

const handshake = (sn: string) =>
  [
    `GET OPTION FROM: ${sn}`,
    'ATTLOGStamp=None',
    'OPERLOGStamp=9999',
    'ErrorDelay=30',
    'Delay=10',
    'TransTimes=00:00;14:05',
    'TransInterval=1',
    'TransFlag=TransData AttLog OpLog',
    'TimeZone=330',
    'Realtime=1',
    'Encrypt=0',
  ].join('\n');

/**
 * ZKTeco ADMS (push) endpoints. `/iclock` par mount karo.
 * Ye router unauthenticated hai (device login nahi karti), isliye
 * ATTENDANCE_ALLOWED_SNS set karna ya sirf LAN par expose karna.
 */
export function createAdmsRouter(db: Db, config: AttendanceConfig): Router {
  const r = Router();
  r.use(express.text({ type: '*/*', limit: '5mb' }));

  // Device gate + last_seen
  r.use(async (req, res, next) => {
    const sn = typeof req.query.SN === 'string' ? req.query.SN : '';
    if (!SN_RE.test(sn)) return void res.status(400).type('text/plain').send('ERROR: SN');
    if (config.allowedSns.length && !config.allowedSns.includes(sn))
      return void res.status(403).type('text/plain').send('ERROR: device not allowed');
    const ip = (req.socket.remoteAddress ?? '').replace('::ffff:', '');
    await db
      .insert(attendanceDevices)
      .values({ sn, ip })
      .onConflictDoUpdate({ target: attendanceDevices.sn, set: { ip, lastSeen: sql`now()` } });
    res.locals.sn = sn;
    next();
  });

  r.get('/cdata', (_req, res) => void res.type('text/plain').send(handshake(res.locals.sn)));

  r.post('/cdata', async (req, res) => {
    const sn: string = res.locals.sn;
    const table = String(req.query.table ?? '').toUpperCase();
    const body = typeof req.body === 'string' ? req.body : '';

    if (table === 'ATTLOG') {
      const punches = parseAttlog(body);
      for (let i = 0; i < punches.length; i += 500) {
        await db
          .insert(attendancePunches)
          .values(punches.slice(i, i + 500).map((p) => ({ ...p, deviceSn: sn })))
          .onConflictDoNothing();
      }
    } else if (table === 'OPERLOG') {
      for (const u of parseOperlogUsers(body)) {
        await db
          .insert(attendancePeople)
          .values({ pin: u.pin, name: u.name || null })
          .onConflictDoUpdate({
            target: attendancePeople.pin,
            set: { name: sql`coalesce(nullif(${u.name}, ''), ${attendancePeople.name})` },
          });
      }
    }
    res.type('text/plain').send('OK');
  });

  r.get('/getrequest', (_req, res) => void res.type('text/plain').send('OK'));
  r.post('/devicecmd', (_req, res) => void res.type('text/plain').send('OK'));
  r.get('/ping', (_req, res) => void res.type('text/plain').send('OK'));

  return r;
}
