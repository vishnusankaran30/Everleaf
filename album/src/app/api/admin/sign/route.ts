import { bad, body, errMsg, ok, toId } from "@/lib/api";
import { guardApi } from "@/lib/auth";
import { signUpload } from "@/lib/cloudinary-server";
import { db } from "@/db";
import { albums } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function POST(req: Request) {
  const g = await guardApi(req); if (g) return g;
  const b = await body<{ albumId?: number; kind?: "image" | "audio" }>(req);
  const id = toId(String(b.albumId));
  if (!id) return bad("albumId required");
  const a = (await db().select({ slug: albums.slug }).from(albums).where(eq(albums.id, id)).limit(1))[0];
  if (!a) return bad("Album not found", 404);
  try {
    return ok(signUpload({ folder: `everleaf/${a.slug}`, kind: b.kind === "audio" ? "audio" : "image" }));
  } catch (e) { return bad(errMsg(e), 500); }
}
