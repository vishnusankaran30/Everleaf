import { eq } from "drizzle-orm";
import { bad, body, ok, toId } from "@/lib/api";
import { guardApi } from "@/lib/auth";
import { db } from "@/db";
import { albums } from "@/db/schema";
import { destroyAsset } from "@/lib/cloudinary-server";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(req: Request, { params }: Ctx) {
  const g = await guardApi(req); if (g) return g;
  const id = toId((await params).id); if (!id) return bad("Bad id");
  const { publicId } = await body<{ publicId?: string }>(req);
  const a = (await db().select().from(albums).where(eq(albums.id, id)).limit(1))[0];
  if (!a) return bad("Not found", 404);
  if (!publicId || !publicId.startsWith(`everleaf/${a.slug}/`)) return bad("Invalid asset");
  if (a.musicPublicId && a.musicPublicId !== publicId) await destroyAsset(a.musicPublicId, "audio").catch(() => {});
  await db().update(albums).set({ musicPublicId: publicId, updatedAt: new Date() }).where(eq(albums.id, id));
  return ok();
}

export async function DELETE(req: Request, { params }: Ctx) {
  const g = await guardApi(req); if (g) return g;
  const id = toId((await params).id); if (!id) return bad("Bad id");
  const a = (await db().select().from(albums).where(eq(albums.id, id)).limit(1))[0];
  if (!a) return bad("Not found", 404);
  if (a.musicPublicId) await destroyAsset(a.musicPublicId, "audio").catch(() => {});
  await db().update(albums).set({ musicPublicId: null, updatedAt: new Date() }).where(eq(albums.id, id));
  return ok();
}
