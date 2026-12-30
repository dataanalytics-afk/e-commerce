import express from "express";
import { app as web } from "./web/src/app.js";
import { app as crm } from "./crm/src/app.js";
import { env } from "./web/src/config/env.js";
import { env as crmEnv } from "./crm/src/config/env.js";
import { pool as webPool } from "./web/src/config/database.js";
import { pool as crmPool } from "./crm/src/config/database.js";
import { startOrdersScheduler, stopOrdersScheduler } from "./web/src/modules/website/orders/orders.scheduler.js";
import { startMisScheduler, stopMisScheduler } from "./crm/src/jobs/mis.jobs.js";
import { startKeepAlive } from "./web/src/keep-alive.js";

if (env.DATABASE_URL !== crmEnv.DATABASE_URL || env.JWT_SECRET !== crmEnv.JWT_SECRET) {
  throw new Error("Combined CRM and web APIs must share DATABASE_URL and JWT_SECRET while identity and storage are shared");
}

const app = express();
// Route the CRM namespace first so web auth/users cannot shadow CRM endpoints.
app.use((req, res, next) => req.path.startsWith("/api/v1/crm/") ? crm(req, res, next) : next());
app.use(web);
app.use(crm);
let stopKeepAlive: (() => void) | undefined;
const server = app.listen(env.PORT, () => {
  console.log(`Web and CRM APIs listening on port ${env.PORT}`);
  stopKeepAlive = startKeepAlive(env.PORT);
  startOrdersScheduler();
  startMisScheduler();
});
let shuttingDown = false;
for (const signal of ["SIGINT", "SIGTERM"] as const) process.on(signal, () => {
  if (shuttingDown) return;
  shuttingDown = true;
  stopKeepAlive?.();
  stopOrdersScheduler();
  stopMisScheduler();
  server.close(async (error) => {
    try { await Promise.all([webPool.end(), crmPool.end()]); }
    catch (cause) { console.error("Database shutdown failed", cause); process.exitCode = 1; }
    if (error) { console.error("HTTP shutdown failed", error); process.exitCode = 1; }
  });
});
