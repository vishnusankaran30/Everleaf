import { bad, body, ok } from "@/lib/api";
import { createSession, verifyPassword } from "@/lib/auth";
import { clientIp, rateLimit } from "@/lib/ratelimit";

export async function POST(req: Request) {
  if (!(await rateLimit(`login:${clientIp(req)}`, 8, 600))) return bad("Too many attempts. Try again in a few minutes.", 429);
  if (!process.env.ADMIN_PASSWORD_HASH || !process.env.SESSION_SECRET) return bad("Admin is not configured (ADMIN_PASSWORD_HASH / SESSION_SECRET missing).", 500);
  const { password } = await body<{ password?: string }>(req);
  if (!password || !(await verifyPassword(password))) return bad("Incorrect password", 401);
  await createSession();
  return ok();
}
