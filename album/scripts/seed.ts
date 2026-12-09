import { config } from "dotenv";
config({ path: ".env.local" });
config();
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { eq } from "drizzle-orm";
import * as schema from "../src/db/schema";
import { DEMO_ALBUM, DEMO_PHOTOS } from "../src/lib/seed-data";
import { DEMO_PREFIX } from "../src/lib/images";

async function main() {
  if (!process.env.DATABASE_URL) throw new Error("Set DATABASE_URL in .env.local first");
  const db = drizzle(neon(process.env.DATABASE_URL), { schema });
  const existing = await db.query.albums.findFirst({ where: eq(schema.albums.slug, DEMO_ALBUM.slug) });
  if (existing) {
    console.log(`Demo album "${DEMO_ALBUM.slug}" already exists (id ${existing.id}) — nothing to do.`);
    return;
  }
  const [album] = await db.insert(schema.albums).values({
    title: DEMO_ALBUM.title,
    slug: DEMO_ALBUM.slug,
    description: DEMO_ALBUM.description,
    coverTitle: DEMO_ALBUM.coverTitle,
    coverSubtitle: DEMO_ALBUM.coverSubtitle,
    dedicationText: DEMO_ALBUM.dedicationText,
    closingText: DEMO_ALBUM.closingText,
    theme: DEMO_ALBUM.theme,
    downloadSettings: DEMO_ALBUM.downloadSettings,
    isPublished: true,
  }).returning();
  await db.insert(schema.photos).values(
    DEMO_PHOTOS.map((p, i) => ({
      albumId: album.id,
      cloudinaryPublicId: `${DEMO_PREFIX}${p.n}`, // served by /api/demo/[n] (generated placeholders)
      caption: p.caption,
      note: p.note,
      rotation: p.rotation,
      frameOverride: p.frameOverride,
      position: i,
      width: p.width,
      height: p.height,
    })),
  );
  console.log(`✓ Seeded "${DEMO_ALBUM.title}" with ${DEMO_PHOTOS.length} placeholder photos`);
}
main().catch((e) => { console.error(e); process.exit(1); });
