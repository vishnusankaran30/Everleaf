import Link from "next/link";
import { AppLogo } from "./AppLogo";
import { ModeToggle } from "./ModeToggle";

export function AppHeader({ current }: { current?: "home" | "appearance" }) {
  return (
    <header className="app-header is-top pt-safe">
      <div className="container-app flex h-16 items-center justify-between gap-3">
        <Link href="/" aria-label="Everleaf home" className="shrink-0"><AppLogo size={34} /></Link>
        <nav className="flex items-center gap-1" aria-label="Main">
          <a href="/#features" className="nav-link hidden md:inline-flex">Features</a>
          <Link href="/album/papa-turns-three" className="nav-link hidden sm:inline-flex">Demo album</Link>
          <Link href="/appearance" className="nav-link" aria-current={current === "appearance" ? "page" : undefined}>Customize</Link>
          <ModeToggle className="nav-link !px-3" />
          <Link href="/admin" className="btn-primary ml-1 hidden min-h-11 px-5 text-sm sm:inline-flex">Open app</Link>
        </nav>
      </div>
    </header>
  );
}
