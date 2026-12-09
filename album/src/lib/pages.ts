import type { PublicAlbum, PublicPhoto } from "./types";

export type PageSpec =
  | { kind: "cover" }
  | { kind: "dedication" }
  | { kind: "photo"; photo: PublicPhoto; photoIndex: number }
  | { kind: "notes" }
  | { kind: "closing" }
  | { kind: "back" };

/** cover, dedication(1), photos…, [blank], closing, back  — always an even count so the back cover sits alone. */
export function buildPages(album: Pick<PublicAlbum, "photos">): PageSpec[] {
  const pages: PageSpec[] = [{ kind: "cover" }, { kind: "dedication" }];
  album.photos.forEach((photo, photoIndex) => pages.push({ kind: "photo", photo, photoIndex }));
  if ((pages.length + 2) % 2 !== 0) pages.push({ kind: "notes" });
  pages.push({ kind: "closing" }, { kind: "back" });
  return pages;
}

export function pageLabel(index: number, total: number, spread: boolean): string {
  if (index <= 0) return "Cover";
  if (index >= total - 1) return "Back cover";
  const inner = total - 2;
  if (spread && index + 1 < total - 1) return `Pages ${index}–${index + 1} of ${inner}`;
  return `Page ${index} of ${inner}`;
}
