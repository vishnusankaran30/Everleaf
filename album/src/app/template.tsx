/** Re-mounts on every navigation, which replays the CSS page-enter transition (gated on 3D & motion). */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-enter">{children}</div>;
}
