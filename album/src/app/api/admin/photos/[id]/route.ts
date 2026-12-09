import { eq } from "drizzle-orm";
import { bad, body, ok, str, toId } from "@/lib/api";
import { guardApi } from "@/lib/auth";
import { db } from "@/db";
import { photos } from "@/db/schema";
import { removePhotoAssets } from "@/lib/admin-data";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: Ctx) {
  const g = await guardApi(req); if (g) return g;
  const id = toId((await params).id); if (!id) return bad("Bad id");
  const b = await body<Record<string, unknown>>(req);
  const set: Partial<typeof photos.$inferInsert> = {};
  const cap = str(b.caption, 120); if (cap !== undefined) set.caption = cap;
  const note = str(b.note, 200); if (note !== undefined) set.note = note;
  if ("rotation" in b) {
    set.rotation = b.rotation === null || b.rotation === "" ? null : Math.max(-15, Math.min(15, Number(b.rotation) || 0));
  }
  if ("frameOverride" in b) {
    set.frameOverride = ["polaroid", "plain", "rounded"].includes(String(b.frameOverride)) ? String(b.frameOverride) : null;
  }
  if (!Object.keys(set).length) return bad("Nothing to update");
  await db().update(photos).set(set).where(eq(photos.id, id));
  return ok();
}

export async function DELETE(req: Request, { params }: Ctx) {
  const g = await guardApi(req); if (g) return g;
  const id = toId((await params).id); if (!id) return bad("Bad id");
  const p = (await db().select().from(photos).where(eq(photos.id, id)).limit(1))[0];
  if (!p) return bad("Not found", 404);
  await db().delete(photos).where(eq(photos.id, id));
  await removePhotoAssets([p.cloudinaryPublicId], [id]); // also removes the Cloudinary asset (unless shared)
  return ok();
}
