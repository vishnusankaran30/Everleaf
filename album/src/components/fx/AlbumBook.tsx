"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { fxLive } from "@/lib/fx";
import { isLight, shade } from "@/lib/theme";
import { useTilt } from "./Tilt";

interface BookProps {
  title: string;
  subtitle?: string;
  cover?: string | null;
  color?: string;
  width?: number;
  className?: string;
  /** Idle presentation: slightly turned so the spine and page edge read as a real object. */
  opening?: boolean;
}

/**
 * A physical hardcover photo book built from CSS 3D: board cover with hinge groove, foil title, gloss highlight,
 * visible spine, page block and floor shadow. Tilts with the mouse; the cover cracks open on hover and swings
 * fully open when `opening`. Falls back to a flat, front-facing cover when 3D is off (see globals.css).
 */
export function AlbumBook({ title, subtitle, cover, color = "#42275a", width = 150, className = "", opening, tilt = true }: BookProps & { tilt?: boolean }) {
  const { ref, bind } = useTilt<HTMLDivElement>(1);
  const h = Math.round(width * 1.32);
  const t = Math.max(12, Math.round(width * 0.13));
  const c1 = shade(color, 0.08), c2 = shade(color, -0.34);
  const foil = isLight(color) ? "#5a4326" : "#f1dca6";
  return (
    <div
      ref={ref}
      className={`book3d ${className}`}
      data-opening={opening ? "1" : undefined}
      style={{ ["--bw" as string]: `${width}px`, ["--bh" as string]: `${h}px`, ["--bt" as string]: `${t}px`, ["--c1" as string]: c1, ["--c2" as string]: c2, ["--foil" as string]: foil, width, height: h }}
      {...(tilt ? bind : {})}
      role="img"
      aria-label={`Photo album: ${title}`}
    >
      <i className="book-floor" />
      <div className="book-body">
        <i className="book-back" />
        <i className="book-top" />
        <i className="book-edge" />
        <i className="book-spine" />
        <i className="book-paper" />
        <div className="book-cover">
          <div className="cover-front">
            {cover ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={cover} alt="" draggable={false} loading="lazy" decoding="async" />
            ) : (
              <span className="cover-plain" />
            )}
            <span className="cover-tone" />
            <span className="cover-hinge" />
            <span className="cover-frame" />
            <span className={`cover-label${cover ? " on-photo" : ""}`}>
              <b>{title}</b>
              {subtitle && <small>{subtitle}</small>}
            </span>
            <span className="cover-gloss" />
          </div>
          <div className="cover-inside" />
        </div>
      </div>
    </div>
  );
}

/**
 * A book that is also a link. Selecting it plays the opening animation (when 3D is on) and then navigates;
 * modified clicks / new-tab / keyboard-only users get an immediate normal navigation.
 */
export function BookLink({ href, children, className = "", label }: { href: string; children: (opening: boolean) => React.ReactNode; className?: string; label?: string }) {
  const router = useRouter();
  const [opening, setOpening] = useState(false);
  const timer = useRef<number>(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  return (
    <Link
      href={href}
      aria-label={label}
      className={`book-link ${className}`}
      onClick={(e) => {
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        const f = fxLive();
        if (!f.on) return;
        e.preventDefault();
        setOpening(true);
        timer.current = window.setTimeout(() => router.push(href), 620 * f.t);
      }}
    >
      {children(opening)}
    </Link>
  );
}

/** Self-contained linked book for server-rendered pages (no function props cross the server/client boundary). */
export function LinkedBook({ href, label, shelf = false, ...book }: Omit<BookProps, "opening"> & { href: string; label: string; shelf?: boolean }) {
  return (
    <BookLink href={href} label={label}>
      {(opening) => {
        const b = <AlbumBook {...book} opening={opening} />;
        return shelf ? <span className="shelf !bg-none">{b}</span> : b;
      }}
    </BookLink>
  );
}
