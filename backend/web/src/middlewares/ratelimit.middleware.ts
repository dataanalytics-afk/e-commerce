import type { RequestHandler } from "express";

type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();

/**
 * Simple in-memory rate limiter (per process).
 * Fine for single-server; use Redis in multi-instance production.
 */
export function rateLimit(options: {
  windowMs: number;
  max: number;
  key?: (req: Parameters<RequestHandler>[0]) => string;
}): RequestHandler {
  const { windowMs, max, key } = options;

  return (req, res, next) => {
    const id =
      key?.(req) ??
      `${req.ip ?? "unknown"}:${req.path}`;
    const now = Date.now();
    let bucket = buckets.get(id);

    if (!bucket || now >= bucket.resetAt) {
      bucket = { count: 0, resetAt: now + windowMs };
      buckets.set(id, bucket);
    }

    bucket.count += 1;

    res.setHeader("X-RateLimit-Limit", String(max));
    res.setHeader(
      "X-RateLimit-Remaining",
      String(Math.max(0, max - bucket.count)),
    );
    res.setHeader("X-RateLimit-Reset", String(Math.ceil(bucket.resetAt / 1000)));

    if (bucket.count > max) {
      res.status(429).json({
        success: false,
        message: "Too many requests. Please try again later.",
      });
      return;
    }

    next();
  };
}

/** Auth endpoints: 20 attempts / 15 min per IP */
export const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  key: (req) => `auth:${req.ip ?? "unknown"}`,
});