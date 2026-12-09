"use client";
import { useState } from "react";
import type { Fx } from "@/lib/fx";

const PAGES = [1, 3, 5, 7, 2, 4];

/** Small CSS-3D page-turn demo for the settings preview: honours page-turn style, speed, shadow & perspective. */
export function MiniFlip({ fx }: { fx: Fx }) {
  const leaves = 3;
  const [page, setPage] = useState(0); // number of leaves turned
  const base = fx.pageTurn === "instant" ? 0.14 : fx.pageTurn === "soft" ? 0.6 : 1.0;
  const dur = (base * 100) / fx.speed;
  const shade = fx.pageTurn === "instant" ? 0 : (fx.pageTurn === "soft" ? 0.35 : 0.8) * (fx.shadow / 100);
  const turn = (d: number) => setPage((p) => Math.max(0, Math.min(leaves, p + d)));
  return (
    <div className="space-y-2">
      <div className="mf-stage" style={{ perspective: fx.enabled ? fx.perspective : 2400 }}>
        <div className="mf-book" style={{ transform: page === 0 ? "translateX(-50%)" : page === leaves ? "translateX(50%)" : "none", transition: `transform ${dur}s cubic-bezier(.3,.7,.2,1)` }}>
          <div className="mf-page mf-base" aria-hidden>{/* eslint-disable-next-line @next/next/no-img-element */}<img src={`/api/demo/${PAGES[5]}?s=thumb`} alt="" /></div>
          {Array.from({ length: leaves }).map((_, i) => {
            const flipped = i < page;
            return (
              <div
                key={i}
                className="mf-leaf"
                style={{ zIndex: flipped ? i : leaves - i, transform: `rotateY(${flipped ? -180 : 0}deg)`, transition: `transform ${dur}s cubic-bezier(.45,.05,.25,1)` }}
              >
                <div className="mf-face mf-front">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={`/api/demo/${PAGES[i * 2]}?s=thumb`} alt="" /></div>
                <div className="mf-face mf-back">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={`/api/demo/${PAGES[i * 2 + 1]}?s=thumb`} alt="" /></div>
                <i key={page} className={`mf-sweep${page > 0 ? " go" : ""}`} style={{ ["--mfd" as string]: `${dur}s`, ["--mfs" as string]: shade.toFixed(2) }} />
              </div>
            );
          })}
        </div>
      </div>
      <div className="flex items-center justify-between gap-2">
        <button type="button" className="btn-ghost !min-h-9 whitespace-nowrap !px-3" onClick={() => turn(-1)} disabled={page === 0} aria-label="Previous page">←</button>
        <span className="min-w-0 truncate text-center text-xs text-fg/55">{fx.pageTurn === "instant" ? "Instant" : fx.pageTurn === "soft" ? "Soft turn" : "Realistic turn"} · {dur.toFixed(2)}s</span>
        <button type="button" className="btn-ghost !min-h-9 whitespace-nowrap !px-3" onClick={() => turn(1)} disabled={page === leaves}>Turn →</button>
      </div>
    </div>
  );
}
