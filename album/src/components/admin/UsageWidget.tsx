"use client";
import { useEffect, useState } from "react";

interface Usage { used: number; limit: number; percent: number }

export function UsageWidget() {
  const [u, setU] = useState<Usage | null | undefined>(undefined);
  const [err, setErr] = useState("");
  useEffect(() => {
    fetch("/api/admin/usage").then(async (r) => {
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      setU(j.usage);
    }).catch((e) => { setErr(e.message); setU(null); });
  }, []);

  const pct = u ? Math.min(100, u.percent) : 0;
  const warn = u && u.percent >= 80;
  return (
    <section className={`card mb-6 p-4 sm:p-5 ${warn ? "!border-[#e0a43a]" : ""}`} aria-label="Cloudinary usage">
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <h2 className="text-sm font-semibold">Cloudinary credits this month</h2>
        <span className="text-sm tabular-nums text-fg/70">{u === undefined ? "…" : u ? `${u.used.toFixed(2)} / ${u.limit} credits` : "—"}</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-fg/10">
        <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: warn ? "#e0a43a" : "linear-gradient(90deg,#42275a,#a577a0)" }} />
      </div>
      {warn && <p className="mt-2 text-sm text-[#e0a43a]" role="alert">⚠ You've used {u!.percent.toFixed(0)}% of the free credits. Consider turning off ZIP/PDF downloads or waiting for the monthly reset to stay free.</p>}
      {u === null && <p className="mt-2 text-xs text-fg/55">{err || "Cloudinary isn't configured yet."}</p>}
    </section>
  );
}
