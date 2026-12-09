"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { stableRotation } from "@/lib/theme";
import type { DownloadFormat, FrameStyle, PublicAlbum, Theme, WatermarkPosition } from "@/lib/types";
import { PhotosTab } from "./PhotosTab";
import { DetailsTab } from "./DetailsTab";
import { ThemeTab } from "./ThemeTab";
import { DownloadsTab } from "./DownloadsTab";

export interface EditorPhoto {
  id: number; src: string; thumb: string; medium: string; caption: string; note: string; rotation: number | null;
  frameOverride: FrameStyle | null; width: number; height: number;
}
export interface EditorAlbum {
  id: number; title: string; slug: string; description: string;
  coverTitle: string; coverSubtitle: string; dedicationText: string; closingText: string;
  theme: Theme; isPublished: boolean; musicUrl: string | null; hasMusic: boolean;
  viewCount: number; downloadCount: number;
  downloads: {
    enabled: boolean; formats: DownloadFormat[]; hasPassword: boolean;
    watermark: { enabled: boolean; text: string; position: WatermarkPosition };
    newPassword?: string; clearPassword?: boolean;
  };
}

const TABS = [["photos", "Photos"], ["theme", "Theme & preview"], ["downloads", "Downloads"], ["details", "Details"]] as const;
type Tab = (typeof TABS)[number][0];

export function AlbumEditor({ initialAlbum, initialPhotos }: { initialAlbum: EditorAlbum; initialPhotos: EditorPhoto[] }) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("photos");
  const [draft, setDraft] = useState(initialAlbum);
  const [photos, setPhotos] = useState(initialPhotos);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ t: string; bad?: boolean } | null>(null);

  const update = (p: Partial<EditorAlbum>) => { setDraft((d) => ({ ...d, ...p })); setDirty(true); };

  useEffect(() => {
    const h = (e: BeforeUnloadEvent) => { if (dirty) e.preventDefault(); };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  const flash = (t: string, bad = false) => { setMsg({ t, bad }); setTimeout(() => setMsg(null), 2800); };

  async function save() {
    setSaving(true);
    const d = draft.downloads;
    const r = await fetch(`/api/admin/albums/${draft.id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: draft.title, slug: draft.slug, description: draft.description,
        coverTitle: draft.coverTitle, coverSubtitle: draft.coverSubtitle,
        dedicationText: draft.dedicationText, closingText: draft.closingText, theme: draft.theme,
        downloadSettings: { enabled: d.enabled, formats: d.formats, watermark: d.watermark, password: d.newPassword, clearPassword: d.clearPassword },
      }),
    });
    const j = await r.json();
    setSaving(false);
    if (!r.ok) return flash(j.error || "Save failed", true);
    setDraft((x) => ({ ...x, slug: j.slug, downloads: { ...x.downloads, hasPassword: x.downloads.clearPassword ? false : x.downloads.hasPassword || !!x.downloads.newPassword, newPassword: undefined, clearPassword: false } }));
    setDirty(false);
    flash("Saved — live on the public album");
    router.refresh();
  }

  async function togglePublish() {
    const next = !draft.isPublished;
    const r = await fetch(`/api/admin/albums/${draft.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ isPublished: next }) });
    if (r.ok) { setDraft((d) => ({ ...d, isPublished: next })); flash(next ? "Published" : "Moved to drafts"); } else flash("Couldn't change status", true);
  }

  const shareUrl = () => `${window.location.origin}/album/${draft.slug}`;
  async function copyLink() {
    try { await navigator.clipboard.writeText(shareUrl()); flash("Share link copied"); } catch { flash("Couldn't copy", true); }
  }

  // Draft → exactly what the public viewer gets (instant live preview, no save needed)
  const preview: PublicAlbum = useMemo(() => ({
    id: draft.id, slug: draft.slug, title: draft.title, description: draft.description, coverTitle: draft.coverTitle || draft.title,
    coverSubtitle: draft.coverSubtitle, dedicationText: draft.dedicationText, closingText: draft.closingText,
    theme: draft.theme, musicUrl: null,
    downloads: { enabled: false, formats: [], hasPassword: false },
    photos: photos.map((p) => ({
      id: p.id, src: p.src, thumb: p.thumb, medium: p.medium, caption: p.caption, note: p.note,
      rotation: p.rotation ?? stableRotation(p.id), frame: p.frameOverride ?? draft.theme.frame, width: p.width, height: p.height,
    })),
  }), [draft, photos]);

  return (
    <div className="pb-24">
      <header className="sticky top-[57px] z-10 border-b border-border bg-bg/90 px-4 py-3 backdrop-blur md:top-0 sm:px-8">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 gap-y-2">
          <Link href="/admin" className="text-sm text-fg/60 hover:text-fg">← Albums</Link>
          <h1 className="min-w-0 flex-1 truncate text-lg font-semibold">{draft.title}</h1>
          <button onClick={togglePublish} className={`min-h-9 rounded-full px-3 text-xs font-semibold ${draft.isPublished ? "bg-emerald-500/90 text-white" : "border border-border text-fg/70"}`} aria-pressed={draft.isPublished}>
            {draft.isPublished ? "Published" : "Draft — click to publish"}
          </button>
          <a className="btn-ghost" target="_blank" rel="noreferrer" href={`/album/${draft.slug}`}>Open public album ↗</a>
          <button className="btn-ghost" onClick={copyLink}>Copy share link</button>
          <button className="btn-primary min-h-10 px-5 text-sm" onClick={save} disabled={saving || !dirty}>{saving ? "Saving…" : dirty ? "Save changes" : "Saved"}</button>
        </div>
        <nav className="mx-auto mt-3 flex max-w-7xl gap-1 overflow-x-auto" role="tablist">
          {TABS.map(([k, l]) => (
            <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`min-h-10 shrink-0 rounded-lg px-4 text-sm font-medium ${tab === k ? "bg-fg/10 text-fg" : "text-fg/55 hover:bg-fg/5"}`}>{l}{k === "photos" ? ` (${photos.length})` : ""}</button>
          ))}
        </nav>
      </header>

      {!draft.isPublished && <p className="mx-auto mt-4 max-w-7xl px-4 text-sm text-[#e0a43a] sm:px-8">This album is a draft — the public link shows “not found” until you publish it.</p>}

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-8">
        {tab === "photos" && <PhotosTab albumId={draft.id} photos={photos} setPhotos={setPhotos} />}
        {tab === "theme" && <ThemeTab draft={draft} update={update} preview={preview} />}
        {tab === "downloads" && <DownloadsTab draft={draft} update={update} />}
        {tab === "details" && <DetailsTab draft={draft} update={update} setMusic={(url) => setDraft((d) => ({ ...d, musicUrl: url, hasMusic: !!url }))} />}
      </main>

      {msg && <div role="status" className={`fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full border px-5 py-2.5 text-sm shadow-xl ${msg.bad ? "border-[#f0707e]/50 bg-surface text-[#f0707e]" : "border-border bg-surface"}`}>{msg.t}</div>}
    </div>
  );
}
