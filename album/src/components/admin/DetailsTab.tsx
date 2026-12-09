"use client";
import { useState } from "react";
import { slugify } from "@/lib/theme";
import { uploadToCloudinary } from "@/lib/upload-client";
import type { EditorAlbum } from "./AlbumEditor";

export function DetailsTab({ draft, update, setMusic }: { draft: EditorAlbum; update: (p: Partial<EditorAlbum>) => void; setMusic: (url: string | null) => void }) {
  const [pct, setPct] = useState<number | null>(null);
  const [err, setErr] = useState("");

  async function onMusic(file: File) {
    setErr(""); setPct(0);
    try {
      const up = await uploadToCloudinary(file, draft.id, "audio", setPct);
      const r = await fetch(`/api/admin/albums/${draft.id}/music`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ publicId: up.publicId }) });
      if (!r.ok) throw new Error((await r.json()).error);
      const list = await fetch(`/api/admin/albums/${draft.id}`).then((x) => x.json()).catch(() => null);
      setMusic(list?.musicUrl ?? "pending");
    } catch (e) { setErr((e as Error).message); }
    setPct(null);
  }
  async function removeMusic() {
    const r = await fetch(`/api/admin/albums/${draft.id}/music`, { method: "DELETE" });
    if (r.ok) setMusic(null); else setErr((await r.json()).error);
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <section className="card space-y-4 p-4">
        <div><label className="label" htmlFor="title">Title</label><input id="title" className="field" value={draft.title} maxLength={120} onChange={(e) => update({ title: e.target.value })} /></div>
        <div>
          <label className="label" htmlFor="slug">Slug (public URL)</label>
          <div className="flex items-center gap-2"><span className="hidden text-sm text-fg/50 sm:inline">/album/</span><input id="slug" className="field" value={draft.slug} onChange={(e) => update({ slug: slugify(e.target.value) })} /></div>
          <p className="mt-1 text-xs text-fg/50">Changing the slug changes the share link.</p>
        </div>
        <div><label className="label" htmlFor="desc">Description</label><textarea id="desc" className="field" rows={3} maxLength={500} value={draft.description} onChange={(e) => update({ description: e.target.value })} /></div>
      </section>

      <section className="card space-y-3 p-4">
        <h3 className="font-semibold">Background music</h3>
        <p className="text-sm text-fg/60">Optional. Visitors get a toggle — it never autoplays.</p>
        {draft.hasMusic && draft.musicUrl && draft.musicUrl !== "pending" && <audio controls src={draft.musicUrl} className="w-full" preload="none" />}
        {draft.hasMusic && <button className="btn-ghost btn-danger" onClick={removeMusic}>Remove music</button>}
        <label className="btn-ghost cursor-pointer">
          {draft.hasMusic ? "Replace audio file" : "Upload audio file"}
          <input type="file" accept="audio/*" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) onMusic(f); e.target.value = ""; }} />
        </label>
        {pct !== null && <div className="h-1.5 overflow-hidden rounded-full bg-fg/10"><div className="h-full bg-accent transition-all" style={{ width: `${pct}%` }} /></div>}
        {err && <p role="alert" className="text-sm text-[#f0707e]">{err}</p>}
      </section>

      <section className="card p-4 text-sm text-fg/65">
        <p>{draft.viewCount} views · {draft.downloadCount} downloads</p>
      </section>
    </div>
  );
}
