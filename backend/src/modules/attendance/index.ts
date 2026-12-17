import express, { type Express, type RequestHandler } from 'express';
import type { Server } from 'node:http';
import { createAdmsRouter } from './adms.js';
import { apiKeyAuth, createAttendanceApiRouter } from './api.js';
import { getConfig, type AttendanceConfig } from './config.js';
import { createAttendanceService } from './service.js';
import type { Db } from './types.js';

export * from './schema.js';
export { getConfig } from './config.js';
// export type { Db } from './types.js';

type Opts = {
  /** Apna admin auth middleware (e.g. requireAdmin). Na do to ATTENDANCE_API_KEY se x-api-key chalega */
  apiAuth?: RequestHandler;
  config?: AttendanceConfig;
};

/**
 * Same server/port par mount karo:
 *   mountAttendance(app, db, { apiAuth: requireAdmin });
 * NOTE: `/iclock` ko global body-parsers se PEHLE mount karo.
 */
export function mountAttendance(app: Express, db: Db, opts: Opts = {}) {
  const config = opts.config ?? getConfig();
  const svc = createAttendanceService(db, config);
  app.use('/iclock', createAdmsRouter(db, config));
  app.use('/api/attendance', createAttendanceApiRouter(svc, config, opts.apiAuth ?? apiKeyAuth(config.apiKey)));
  return { svc, config };
}

/**
 * Alag port par sirf machine ke liye listener (machine ke "Server Port" jaisa, e.g. 8081).
 * Machine HTTPS nahi bolti, isliye ye plain HTTP par chalta hai.
 */
export function startAdmsServer(db: Db, config: AttendanceConfig = getConfig()): Server {
  const app = express();
  app.use('/iclock', createAdmsRouter(db, config));
  return app.listen(config.admsPort, '0.0.0.0', () =>
    console.log(`[attendance] ADMS listener on :${config.admsPort}`),
  );
}
