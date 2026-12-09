import { hasDb } from "@/db";
import { listAlbumCards } from "@/lib/admin-data";
import { photoUrl } from "@/lib/images";
import { SetupNotice } from "@/components/admin/SetupNotice";
import { AlbumCards } from "@/components/admin/AlbumCards";
import { UsageWidget } from "@/components/admin/UsageWidget";

export const dynamic = "force-dynamic";

export default async function Dashboard() {
  if (!hasDb()) return <SetupNotice />;
  const cards = await listAlbumCards();
  const items = cards.map((a) => ({
    id: a.id, title: a.title, slug: a.slug, isPublished: a.isPublished, photoCount: a.photoCount,
    views: a.viewCount, downloads: a.downloadCount, createdAt: a.createdAt.toISOString(),
    cover: a.coverPublicId ? photoUrl(a.coverPublicId, "medium") : null,
    coverColor: a.theme.coverColor,
  }));
  return (
    <main className="mx-auto max-w-6xl px-4 py-6 sm:px-8 sm:py-10">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Albums</h1>
          <p className="text-sm text-fg/60">{items.length} album{items.length === 1 ? "" : "s"}</p>
        </div>
      </div>
      <UsageWidget />
      <AlbumCards items={items} />
    </main>
  );
}
