import { bad, body, ok, str } from "@/lib/api";
import { guardApi } from "@/lib/auth";
import { db } from "@/db";
import { albums } from "@/db/schema";
import { uniqueSlug } from "@/lib/admin-data";
import { DEFAULT_DOWNLOADS, DEFAULT_THEME } from "@/lib/theme";

export async function POST(req: Request) {
  const g = await guardApi(req); if (g) return g;
  const b = await body<{ title?: string }>(req);
  const title = str(b.title, 120)?.trim();
  if (!title) return bad("Title is required");
  const slug = await uniqueSlug(title);
  const [row] = await db().insert(albums).values({
    title, slug, coverTitle: title, coverSubtitle: "",
    dedicationText: "To our little star,\nWrite a few words that make this album yours.\n— With love",
    closingText: "The end\nThank you for flipping through.",
    theme: DEFAULT_THEME, downloadSettings: DEFAULT_DOWNLOADS,
  }).returning();
  return ok({ id: row.id, slug: row.slug }, 201);
}
