import { notFound } from "next/navigation";
import { hasDb } from "@/db";
import { getAlbumWithPhotos, toEditorPhotos } from "@/lib/admin-data";
import { audioUrl } from "@/lib/images";
import { mergeDownloads, mergeTheme } from "@/lib/theme";
import { SetupNotice } from "@/components/admin/SetupNotice";
import { AlbumEditor, type EditorAlbum, type EditorPhoto } from "@/components/admin/AlbumEditor";

export const dynamic = "force-dynamic";

export default async function EditAlbum({ params }: { params: Promise<{ id: string }> }) {
  if (!hasDb()) return <SetupNotice />;
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const data = await getAlbumWithPhotos(id);
  if (!data) notFound();
  const { album, photos } = data;
  const dl = mergeDownloads(album.downloadSettings);

  const a: EditorAlbum = {
    id: album.id, title: album.title, slug: album.slug, description: album.description,
    coverTitle: album.coverTitle, coverSubtitle: album.coverSubtitle,
    dedicationText: album.dedicationText, closingText: album.closingText,
    theme: mergeTheme(album.theme), isPublished: album.isPublished,
    musicUrl: audioUrl(album.musicPublicId), hasMusic: !!album.musicPublicId,
    viewCount: album.viewCount, downloadCount: album.downloadCount,
    downloads: { enabled: dl.enabled, formats: dl.formats, hasPassword: !!dl.passwordHash, watermark: dl.watermark },
  };
  const ps: EditorPhoto[] = toEditorPhotos(photos);
  return <AlbumEditor initialAlbum={a} initialPhotos={ps} />;
}
