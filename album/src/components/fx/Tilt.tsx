"use client";
import { useCallback, useEffect, useRef } from "react";
import { fxLive } from "@/lib/fx";

/**
 * Mouse-driven 3D tilt. Sets --rx/--ry/--mx/--my on the element; CSS (see globals.css) turns them into a
 * perspective rotation. Mouse only (touch never tilts), one rAF per frame, and a no-op when 3D is off,
 * the hover style isn't "tilt", or the user prefers reduced motion.
 */
export function useTilt<T extends HTMLElement>(scale = 1) {
  const ref = useRef<T>(null);
  const raf = useRef(0);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const onPointerEnter = useCallback((e: React.PointerEvent<T>) => {
    if (e.pointerType === "mouse") ref.current?.setAttribute("data-hot", "1");
  }, []);
  const onPointerMove = useCallback((e: React.PointerEvent<T>) => {
    if (e.pointerType !== "mouse") return;
    const el = ref.current;
    if (!el) return;
    const f = fxLive();
    if (!f.on || f.hover !== "tilt") return;
    const { clientX, clientY } = e;
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(() => {
      const r = el.getBoundingClientRect();
      const px = Math.max(0, Math.min(1, (clientX - r.left) / r.width));
      const py = Math.max(0, Math.min(1, (clientY - r.top) / r.height));
      const max = f.tilt * Math.min(1.6, f.int * 1.6) * scale;
      el.style.setProperty("--ry", `${((px - 0.5) * 2 * max).toFixed(2)}deg`);
      el.style.setProperty("--rx", `${(-(py - 0.5) * 2 * max).toFixed(2)}deg`);
      el.style.setProperty("--mx", `${(px * 100).toFixed(1)}%`);
      el.style.setProperty("--my", `${(py * 100).toFixed(1)}%`);
    });
  }, [scale]);
  const onPointerLeave = useCallback(() => {
    cancelAnimationFrame(raf.current);
    const el = ref.current;
    if (!el) return;
    el.removeAttribute("data-hot");
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--ry", "0deg");
  }, []);

  return { ref, bind: { onPointerEnter, onPointerMove, onPointerLeave } };
}

export function Tilt({ children, className = "", style, scale = 1, glare = true }: { children: React.ReactNode; className?: string; style?: React.CSSProperties; scale?: number; glare?: boolean }) {
  const { ref, bind } = useTilt<HTMLDivElement>(scale);
  return (
    <div ref={ref} className={`tilt ${className}`} style={style} {...bind}>
      {children}
      {glare && <span className="tilt-glare" aria-hidden />}
    </div>
  );
}
