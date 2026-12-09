"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AppLogo } from "@/components/shell/AppLogo";
import { ModeToggle } from "@/components/shell/ModeToggle";

const I = (d: string) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={d} /></svg>
);
const ICONS = {
  albums: I("M4 5a2 2 0 012-2h12a2 2 0 012 2v14a2 2 0 01-2 2H6a2 2 0 01-2-2zM8 3v18M12 8h4M12 12h4"),
  appearance: I("M12 3a9 9 0 100 18c1.1 0 2-.9 2-2 0-.6-.3-1-.6-1.4-.3-.4-.4-.8-.4-1.2 0-1.1.9-2 2-2h2.3A3.7 3.7 0 0021 10.8C21 6.5 17 3 12 3zM7.5 11.5h.01M10 7.5h.01M14.5 7.5h.01"),
  site: I("M10 14a3.5 3.5 0 005 0l3-3a3.5 3.5 0 00-5-5l-.5.5M14 10a3.5 3.5 0 00-5 0l-3 3a3.5 3.5 0 005 5l.5-.5"),
};

export function Sidebar() {
  const path = usePathname();
  const router = useRouter();

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" });
    router.replace("/admin/login"); router.refresh();
  }
  const item = (href: string, label: string, icon: React.ReactNode, active: boolean) => (
    <Link href={href} aria-current={active ? "page" : undefined} className="nav-link gap-2.5 !px-3">{icon}<span>{label}</span></Link>
  );
  return (
    <aside className="app-header sticky top-0 z-30 flex shrink-0 items-center gap-2 overflow-x-auto border-b border-border bg-surface px-3 py-2 md:h-dvh md:w-64 md:flex-col md:items-stretch md:gap-1 md:overflow-visible md:border-b-0 md:border-r md:px-4 md:py-6">
      <Link href="/admin" className="mr-2 shrink-0 px-2 md:mb-6 md:mr-0"><AppLogo size={34} /></Link>
      <nav className="flex items-center gap-1 md:flex-col md:items-stretch" aria-label="Admin">
        {item("/admin", "Albums", ICONS.albums, path === "/admin" || path.startsWith("/admin/albums"))}
        {item("/appearance", "Appearance", ICONS.appearance, path === "/appearance")}
        <a href="/" target="_blank" rel="noreferrer" className="nav-link gap-2.5 !px-3">{ICONS.site}<span>Landing page ↗</span></a>
      </nav>
      <div className="ml-auto flex items-center gap-1 md:ml-0 md:mt-auto md:flex-col md:items-stretch">
        <ModeToggle className="nav-link gap-0 !px-3" label />
        <button onClick={logout} className="nav-link !px-3">Sign out</button>
      </div>
    </aside>
  );
}
