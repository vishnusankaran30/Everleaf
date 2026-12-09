import { eq, sql, and } from "drizzle-orm";
import { bad, body, ok } from "@/lib/api";
import { db, hasDb } from "@/db";
import { albums } from "@/db/schema";
import { clientIp, rateLimit } from "@/lib/ratelimit";

/** Server-side view counter: one count per visitor (IP) per album per 30 minutes, published albums only. */
export async function POST(req: Request) {
  const { slug } = await body<{ slug?: string }>(req);
  if (!slug) return bad("slug required");
  if (!hasDb()) return ok({ counted: false });
  if (!(await rateLimit(`view:${clientIp(req)}:${slug}`, 1, 1800))) return ok({ counted: false });
  await db().update(albums).set({ viewCount: sql`${albums.viewCount} + 1` }).where(and(eq(albums.slug, slug), eq(albums.isPublished, true)));
  return ok({ counted: true });
}
