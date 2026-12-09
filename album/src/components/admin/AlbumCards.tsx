"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AlbumBook, BookLink } from "@/components/fx/AlbumBook";
import { Reveal } from "@/components/fx/Reveal";

interface Item {
  id: number; title: string; slug: string; isPublished: boolean; photoCount: number;
  views: number; downloads: number; createdAt: string; cover: string | null; coverColor: string;
}

export function AlbumCards({ items }: { items: Item[] }) {
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState<number | "new" | null>(null);
  const [confirm, setConfirm] = useState<Item | null>(null);
  const [err, setErr] = useState("");

  async function create(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setBusy("new"); setErr("");
    const r = await fetch("/api/admin/albums", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title }) });
    const j = await r.json();
    if (!r.ok) { setErr(j.error); setBusy(null); return; }
    router.push(`/admin/albums/${j.id}`);
  }
  async function duplicate(a: Item) {
    setBusy(a.id);
    const r = await fetch(`/api/admin/albums/${a.id}`, { method: "POST" });
    setBusy(null);
    if (r.ok) router.refresh(); else setErr((await r.json()).error);
  }
  async function remove(a: Item) {
    setBusy(a.id);
    const r = await fetch(`/api/admin/albums/${a.id}`, { method: "DELETE" });
    setBusy(null); setConfirm(null);
    if (r.ok) router.refresh(); else setErr((await r.json()).error);
  }

  return (
    <>
      {err && <p role="alert" className="mb-4 text-sm text-[#f0707e]">{err}</p>}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <button onClick={() => setCreating(true)} className="flex min-h-[260px] flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border text-fg/60 transition hover:border-accent hover:text-fg">
          <span className="text-3xl leading-none">+</span><span className="text-sm font-medium">New album</span>
        </button>
        {items.map((a, i) => (
          <Reveal key={a.id} delay={Math.min(i, 6) * 60}>
          <article className="card card-hover overflow-hidden">
            <div className="relative">
              <BookLink href={`/admin/albums/${a.id}`} label={`Open ${a.title}`} className="block w-full">
                {(opening) => (
                  <span className="shelf">
                    <AlbumBook title={a.title} cover={a.cover} color={a.coverColor} width={128} opening={opening} />
                  </span>
                )}
              </BookLink>
              <span className={`pointer-events-none absolute right-3 top-3 rounded-full px-2.5 py-1 text-[11px] font-semibold ${a.isPublished ? "bg-emerald-500/90 text-white" : "bg-black/60 text-white/80"}`}>{a.isPublished ? "Published" : "Draft"}</span>
            </div>
            <div className="p-4">
              <h3 className="truncate font-semibold">{a.title}</h3>
              <p className="mt-1 text-xs text-fg/55">{a.photoCount} photos · {a.views} views · {a.downloads} downloads</p>
              <p className="text-xs text-fg/45">Created {new Date(a.createdAt).toLocaleDateString(undefined, { dateStyle: "medium" })}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Link className="btn-ghost" href={`/admin/albums/${a.id}`}>Edit</Link>
                <button className="btn-ghost" disabled={busy === a.id} onClick={() => duplicate(a)}>Duplicate</button>
                <button className="btn-ghost btn-danger" disabled={busy === a.id} onClick={() => setConfirm(a)}>Delete</button>
              </div>
            </div>
          </article>
          </Reveal>
        ))}
      </div>

      {creating && (
        <Modal onClose={() => setCreating(false)} title="New album">
          <form onSubmit={create} className="space-y-4">
            <div><label className="label" htmlFor="t">Title</label><input id="t" autoFocus className="field" placeholder="e.g. Summer in Lisbon" value={title} onChange={(e) => setTitle(e.target.value)} /></div>
            <button className="btn-primary min-h-11 w-full" disabled={busy === "new" || !title.trim()}>{busy === "new" ? "Creating…" : "Create album"}</button>
          </form>
        </Modal>
      )}
      {confirm && (
        <Modal onClose={() => setConfirm(null)} title="Delete album?">
          <p className="mb-4 text-sm text-fg/70">“{confirm.title}” and its {confirm.photoCount} photos will be permanently deleted, including the files in Cloudinary.</p>
          <div className="flex gap-2"><button className="btn-ghost flex-1" onClick={() => setConfirm(null)}>Cancel</button><button className="btn-ghost btn-danger flex-1 !border-[#f0707e]/50" disabled={busy === confirm.id} onClick={() => remove(confirm)}>Delete</button></div>
        </Modal>
      )}
    </>
  );
}

export function Modal({ title, children, onClose }: { title: string; children: React.ReactNode; onClose: () => void }) {
  return (
    <div className="modal-backdrop fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 sm:items-center sm:p-4" onClick={onClose} role="dialog" aria-modal="true" aria-label={title}>
      <div className="card modal-panel w-full max-w-md rounded-b-none p-5 sm:rounded-b-2xl" onClick={(e) => e.stopPropagation()}>
        <h2 className="mb-4 text-lg font-semibold">{title}</h2>
        {children}
      </div>
    </div>
  );
}
