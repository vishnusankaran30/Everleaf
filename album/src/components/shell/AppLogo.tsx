import { Logo } from "@/components/Logo";

/** Renders both logo colourways; CSS shows the right one for the current light/dark mode (no hydration flash). */
export function AppLogo({ size = 34, variant = "full", className }: { size?: number; variant?: "icon" | "full"; className?: string }) {
  return (
    <>
      <span className="logo-dark"><Logo size={size} variant={variant} theme="dark" className={className} /></span>
      <span className="logo-light"><Logo size={size} variant={variant} theme="light" className={className} /></span>
    </>
  );
}
