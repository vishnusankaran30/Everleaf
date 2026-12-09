"use client";
import { useCallback, useRef, useState } from "react";
import { Modal } from "./AlbumCards";
import { uploadToCloudinary } from "@/lib/upload-client";
import { stableRotation } from "@/lib/theme";
import type { EditorPhoto } from "./AlbumEditor";

interface QItem { key: string; name: string; pct: number; status: "queued" | "uploading" | "done" | "error"; error?: string; file: File }

export function PhotosTab({ albumId, photos, setPhotos }: { albumId: number; photos: EditorPhoto[]; setPhotos: React.Dispatch<React.SetStateAction<EditorPhoto[]>> }) {
  const [queue, setQueue] = useState<QItem[]>([]);
  const [over, setOver] = useState(false);
  const [dragId, setDragId] = useState<number | null>(null);
  const [overId, setOverId] = useState<number | null>(null);
  const [del, setDel] = useState<EditorPhoto | null>(null);
  const [saved, setSaved] = useState<number | null>(null);
  const [err, setErr] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);
  const photosRef = useRef(photos); photosRef.current = photos;

  const patchItem = (key: string, p: Partial<QItem>) => setQueue((q) => q.map((i) => (i.key === key ? { ...i, ...p } : i)));

  const uploadOne = useCallback(async (item: QItem) => {
    patchItem(item.key, { status: "uploading", pct: 0, error: undefined });
    try {
      const up = await uploadToCloudinary(item.file, albumId, "image", (pct) => patchItem(item.key, { pct }));
      const caption = item.file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").slice(0, 60);
      const r = await fetch(`/api/admin/albums/${albumId}/photos`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...up, caption }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      // Real URLs are produced server-side (signed); reload the list for the new row.
      const list = await fetch(`/api/admin/albums/${albumId}/photos`).then((x) => x.json());
      setPhotos(list.photos);
      patchItem(item.key, { status: "done", pct: 100 });
      setTimeout(() => setQueue((q) => q.filter((i) => i.key !== item.key)), 2500);
    } catch (e) {
      patchItem(item.key, { status: "error", error: (e as Error).message });
    }
  }, [albumId, setPhotos]);

  async function addFiles(files: FileList | File[]) {
    const imgs = Array.from(files).filter((f) => f.type.startsWith("image/"));
    if (!imgs.length) return;
    const items: QItem[] = imgs.map((file, i) => ({ key: `${Date.now()}-${i}-${file.name}`, name: file.name, pct: 0, status: "queued", file }));
    setQueue((q) => [...q, ...items]);
    // concurrency 3, keep album order = selection order
    let next = 0;
    const worker = async () => { while (next < items.length) { const it = items[next++]; await uploadOne(it); } };
    await Promise.all([worker(), worker(), worker()]);
  }

  async function patchPhoto(id: number, body: Record<string, unknown>) {
    const r = await fetch(`/api/admin/photos/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    if (!r.ok) { setErr((await r.json()).error || "Save failed"); return; }
    setErr(""); setSaved(id); setTimeout(() => setSaved((s) => (s === id ? null : s)), 1200);
  }
  const edit = (id: number, p: Partial<EditorPhoto>) => setPhotos((ps) => ps.map((x) => (x.id === id ? { ...x, ...p } : x)));

  async function persistOrder(list: EditorPhoto[]) {
    const r = await fetch(`/api/admin/albums/${albumId}/photos`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ids: list.map((p) => p.id) }) });
    if (!r.ok) setErr("Couldn't save the new order");
  }
  function move(from: number, to: number) {
    if (to < 0 || to >= photosRef.current.length || from === to) return;
    const list = [...photosRef.current];
    const [m] = list.splice(from, 1);
    list.splice(to, 0, m);
    setPhotos(list); persistOrder(list);
  }
  async function remove(p: EditorPhoto) {
    const r = await fetch(`/api/admin/photos/${p.id}`, { method: "DELETE" });
    setDel(null);
    if (r.ok) setPhotos((ps) => ps.filter((x) => x.id !== p.id)); else setErr((await r.json()).error);
  }

  const busy = queue.some((q) => q.status === "uploading" || q.status === "queued");
  return (
    <div>
      <div
        onDragOver={(e) => { if (e.dataTransfer.types.includes("Files")) { e.preventDefault(); setOver(true); } }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { if (e.dataTransfer.files.length) { e.preventDefault(); setOver(false); addFiles(e.dataTransfer.files); } }}
        className={`mb-5 flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-4 py-8 text-center transition ${over ? "border-accent bg-accent/10" : "border-border"}`}
      >
        <p className="text-sm text-fg/70">Drag &amp; drop photos here — uploaded directly to Cloudinary</p>
        <button className="btn-primary min-h-11 px-5 text-sm" onClick={() => fileInput.current?.click()}>Choose photos</button>
        <input ref={fileInput} type="file" accept="image/*" multiple hidden onChange={(e) => { if (e.target.files) addFiles(e.target.files); e.target.value = ""; }} />
      </div>

      {queue.length > 0 && (
        <ul className="card mb-5 divide-y divide-border" aria-label="Uploads">
          {queue.map((q) => (
            <li key={q.key} className="flex items-center gap-3 p-3 text-sm">
              <span className="min-w-0 flex-1 truncate">{q.name}</span>
              {q.status === "error" ? (
                <>
                  <span className="max-w-[40%] truncate text-xs text-[#f0707e]" title={q.error}>{q.error}</span>
                  <button className="btn-ghost !min-h-8" onClick={() => uploadOne(q)}>Retry</button>
                  <button className="btn-ghost !min-h-8" onClick={() => setQueue((x) => x.filter((i) => i.key !== q.key))}>✕</button>
                </>
              ) : (
                <>
                  <div className="h-1.5 w-28 overflow-hidden rounded-full bg-fg/10"><div className="h-full rounded-full bg-accent transition-all" style={{ width: `${q.pct}%` }} /></div>
                  <span className="w-10 text-right text-xs tabular-nums text-fg/60">{q.status === "done" ? "✓" : q.status === "queued" ? "…" : `${q.pct}%`}</span>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
      {err && <p role="alert" className="mb-3 text-sm text-[#f0707e]">{err}</p>}

      {photos.length === 0 && !busy && <p className="py-10 text-center text-sm text-fg/55">No photos yet — add some to start your book.</p>}

      <ol className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">
        {photos.map((p, i) => (
          <li
            key={p.id}
            draggable
            onDragStart={(e) => { setDragId(p.id); e.dataTransfer.effectAllowed = "move"; }}
            onDragOver={(e) => { if (dragId !== null) { e.preventDefault(); setOverId(p.id); } }}
            onDragEnd={() => { setDragId(null); setOverId(null); }}
            onDrop={(e) => {
              e.preventDefault();
              if (dragId !== null) move(photos.findIndex((x) => x.id === dragId), i);
              setDragId(null); setOverId(null);
            }}
            className={`card flex flex-col gap-3 p-3 transition ${dragId === p.id ? "opacity-40" : ""} ${overId === p.id && dragId !== p.id ? "!border-accent" : ""}`}
          >
            <div className="relative">
              <div className="group relative flex aspect-[4/3] cursor-grab items-center justify-center overflow-hidden rounded-xl bg-fg/[.06] active:cursor-grabbing" title="Drag to reorder">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.medium || p.thumb} alt={p.caption || `Photo ${i + 1}`} className="h-full w-full object-contain transition duration-300 group-hover:scale-[1.03]" loading="lazy" draggable={false} />
                <span className="absolute left-2 top-2 rounded-full bg-black/65 px-2 py-0.5 text-[11px] font-semibold text-white">{i + 1}</span>
                <a href={p.src} target="_blank" rel="noreferrer" draggable={false} className="absolute right-2 top-2 rounded-full bg-black/65 px-2.5 py-1 text-[11px] font-semibold text-white opacity-0 transition group-hover:opacity-100 focus-visible:opacity-100" aria-label="Open full-size preview">Preview ↗</a>
              </div>
              <div className="absolute bottom-2 right-2 flex gap-1">
                <button className="flex h-9 w-9 items-center justify-center rounded-full bg-black/65 text-white disabled:opacity-30" aria-label="Move earlier" disabled={i === 0} onClick={() => move(i, i - 1)}>←</button>
                <button className="flex h-9 w-9 items-center justify-center rounded-full bg-black/65 text-white disabled:opacity-30" aria-label="Move later" disabled={i === photos.length - 1} onClick={() => move(i, i + 1)}>→</button>
              </div>
            </div>
            <div className="min-w-0 flex-1 space-y-2">
              <div>
                <label className="label">Caption {saved === p.id && <span className="ml-1 normal-case text-emerald-400">saved ✓</span>}</label>
                <input className="field" value={p.caption} maxLength={120} onChange={(e) => edit(p.id, { caption: e.target.value })} onBlur={(e) => patchPhoto(p.id, { caption: e.target.value })} />
              </div>
              <div>
                <label className="label">Handwritten note</label>
                <input className="field" value={p.note} maxLength={200} placeholder="optional" onChange={(e) => edit(p.id, { note: e.target.value })} onBlur={(e) => patchPhoto(p.id, { note: e.target.value })} />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="label">Rotation {p.rotation === null ? `(auto ${stableRotation(p.id)}°)` : `${p.rotation}°`}</label>
                  <div className="flex items-center gap-2">
                    <input type="range" min={-8} max={8} step={0.5} className="min-w-0 flex-1 accent-[#a577a0]" value={p.rotation ?? stableRotation(p.id)} onChange={(e) => edit(p.id, { rotation: Number(e.target.value) })} onPointerUp={(e) => patchPhoto(p.id, { rotation: Number((e.target as HTMLInputElement).value) })} onKeyUp={(e) => patchPhoto(p.id, { rotation: Number((e.target as HTMLInputElement).value) })} aria-label="Rotation override" />
                    {p.rotation !== null && <button className="text-xs text-accent underline" onClick={() => { edit(p.id, { rotation: null }); patchPhoto(p.id, { rotation: null }); }}>auto</button>}
                  </div>
                </div>
                <div>
                  <label className="label">Frame</label>
                  <select className="field" value={p.frameOverride ?? ""} onChange={(e) => { const v = (e.target.value || null) as EditorPhoto["frameOverride"]; edit(p.id, { frameOverride: v }); patchPhoto(p.id, { frameOverride: v }); }}>
                    <option value="">Album default</option><option value="polaroid">Polaroid</option><option value="plain">Plain</option><option value="rounded">Rounded</option>
                  </select>
                </div>
              </div>
              <button className="btn-ghost btn-danger !min-h-9" onClick={() => setDel(p)}>Delete</button>
            </div>
          </li>
        ))}
      </ol>

      {del && (
        <Modal title="Delete this photo?" onClose={() => setDel(null)}>
          <p className="mb-4 text-sm text-fg/70">“{del.caption || `Photo ${photos.findIndex((x) => x.id === del.id) + 1}`}” will be removed from the album and its original deleted from Cloudinary.</p>
          <div className="flex gap-2"><button className="btn-ghost flex-1" onClick={() => setDel(null)}>Cancel</button><button className="btn-ghost btn-danger flex-1 !border-[#f0707e]/50" onClick={() => remove(del)}>Delete</button></div>
        </Modal>
      )}
    </div>
  );
}
