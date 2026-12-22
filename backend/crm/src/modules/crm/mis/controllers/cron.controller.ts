import { timingSafeEqual } from "node:crypto";
import type { RequestHandler } from "express";
import { env, trackolapConfigured } from "../../../../config/env.js";
import { tick } from "../../../../jobs/mis.jobs.js";

/**
 * POST /api/v1/mis/cron/tick — called by an external cron (GitHub Actions,
 * cron-job.org, Render Cron) every ~15 minutes. The request also wakes a
 * sleeping server. It only asks "run whatever is due"; the backend decides
 * what that is in IST, and every job slot runs at most once.
 *
 * Auth: header `X-Cron-Secret: <CRON_SECRET>`. No secret configured = 404.
 */

const RESPOND_WITHIN_MS = 25_000;

function secretMatches(given: string | undefined) {
  if (!env.CRON_SECRET || !given) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(env.CRON_SECRET);
  return a.length === b.length && timingSafeEqual(a, b);
}

export const cronTickController: RequestHandler = async (req, res, next) => {
  try {
    if (!env.CRON_SECRET) {
      res.status(404).json({ success: false, message: "Not found" });
      return;
    }
    if (!secretMatches(req.get("x-cron-secret"))) {
      res.status(401).json({ success: false, message: "Invalid cron secret" });
      return;
    }
    if (!trackolapConfigured) {
      res.status(503).json({ success: false, message: "Trackolap is not configured" });
      return;
    }

    // Answer quickly; a long day-close keeps running after the response
    const work = tick();
    const timeout = new Promise<null>((r) => setTimeout(() => r(null), RESPOND_WITHIN_MS));
    const result = await Promise.race([work, timeout]);
    work.catch(() => {}); // errors are logged inside tick()

    if (!result) {
      res.status(202).json({ success: true, message: "Jobs still running — see Sync & jobs in the CRM" });
      return;
    }
    res.json({
      success: true,
      message: result.ran.length ? `Ran: ${result.ran.map((r) => `${r.job} (${r.status})`).join(", ")}` : "Nothing due",
      data: result,
    });
  } catch (err) {
    next(err);
  }
};
