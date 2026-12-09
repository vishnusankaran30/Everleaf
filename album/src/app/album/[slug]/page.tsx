import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublishedAlbum } from "@/lib/albums";
import { AlbumViewer } from "@/components/viewer/AlbumViewer";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ slug: string }>; searchParams?: Promise<{ view?: string }> };
const VIEWS = ["flipbook", "grid", "masonry", "story"] as const;

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const album = await getPublishedAlbum(slug);
  if (!album) return { title: "Album not found" };
  return {
    title: album.title,
    description: `${album.title} — a flipbook photo album made with Everleaf.`,
    openGraph: { title: album.title, siteName: "Everleaf", type: "website" },
    twitter: { card: "summary_large_image", title: album.title },
  };
}

export default async function AlbumPage({ params, searchParams }: Params) {
  const { slug } = await params;
  const view = (await searchParams)?.view;
  const album = await getPublishedAlbum(slug);
  if (!album) notFound();
  return <AlbumViewer album={album} initialView={VIEWS.find((v) => v === view)} />;
}
