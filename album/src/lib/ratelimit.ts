import "server-only";
import { sql } from "drizzle-orm";
import { db, hasDb } from "@/db";

const mem = new Map<string, { count: number; start: number }>();

/**
 * Fixed-window limiter. Uses a Postgres row when a DB is configured (works across serverless
 * instances, no Redis needed) and falls back to process memory for local dev.
 * Returns true when the request is allowed.
 */
export async function rateLimit(key: string, max: number, windowSec: number): Promise<boolean> {
  if (hasDb()) {
    try {
      const res = await db().execute(sql`
        INSERT INTO rate_limits (key, count, window_start) VALUES (${key}, 1, now())
        ON CONFLICT (key) DO UPDATE SET
          count = CASE WHEN rate_limits.window_start < now() - make_interval(secs => ${windowSec}) THEN 1 ELSE rate_limits.count + 1 END,
          window_start = CASE WHEN rate_limits.window_start < now() - make_interval(secs => ${windowSec}) THEN now() ELSE rate_limits.window_start END
        RETURNING count`);
      const row = (res as unknown as { rows: { count: number }[] }).rows[0];
      return Number(row?.count ?? 1) <= max;
    } catch { /* fall through to memory limiter */ }
  }
  const now = Date.now();
  const e = mem.get(key);
  if (!e || now - e.start > windowSec * 1000) { mem.set(key, { count: 1, start: now }); return true; }
  e.count++;
  return e.count <= max;
}

export function clientIp(req: Request): string {
  const h = req.headers;
  return (h.get("x-forwarded-for")?.split(",")[0] || h.get("x-real-ip") || "unknown").trim();
}
