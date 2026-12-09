import { useId } from "react";
import { BRAND, LEAF_LEFT, LEAF_RIGHT } from "@/lib/brand";

interface LogoProps {
  size?: number;
  variant?: "icon" | "full";
  theme?: "dark" | "light";
  className?: string;
}

/** Bare leaf symbol (two pages split by a spine). `outline` is used on album covers. */
export function LeafSymbol({
  size = 48,
  outline = false,
  color = "#ffffff",
  className,
}: { size?: number; outline?: boolean; color?: string; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden="true">
      {outline ? (
        <g fill="none" stroke={color} strokeWidth={1.6} strokeLinejoin="round">
          <path d={LEAF_LEFT} />
          <path d={LEAF_RIGHT} strokeOpacity={0.7} />
          <path d="M32 14 V50" strokeOpacity={0.5} strokeWidth={1} />
        </g>
      ) : (
        <>
          <path d={LEAF_LEFT} fill={color} />
          <path d={LEAF_RIGHT} fill={color} fillOpacity={0.7} />
        </>
      )}
    </svg>
  );
}

export function Logo({ size = 36, variant = "full", theme = "dark", className }: LogoProps) {
  const gid = useId().replace(/:/g, "");
  const icon = (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-label={variant === "icon" ? "Everleaf" : undefined} aria-hidden={variant === "full"} className="shrink-0">
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={BRAND.plum} />
          <stop offset="1" stopColor={BRAND.plumLight} />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill={`url(#${gid})`} />
      <g transform="translate(32 32) scale(0.62) translate(-32 -32)">
        <path d={LEAF_LEFT} fill="#ffffff" />
        <path d={LEAF_RIGHT} fill="#ffffff" fillOpacity={0.7} />
      </g>
    </svg>
  );
  if (variant === "icon") return <span className={className}>{icon}</span>;
  return (
    <span className={`inline-flex items-center gap-2.5 ${className ?? ""}`}>
      {icon}
      <span
        style={{
          fontFamily: "var(--font-inter), Inter, sans-serif",
          fontWeight: 600,
          letterSpacing: "-0.03em",
          fontSize: size * 0.58,
          lineHeight: 1,
          color: theme === "dark" ? "#ffffff" : BRAND.plum,
        }}
      >
        Everleaf
      </span>
    </span>
  );
}
