export function SetupNotice() {
  return (
    <div className="m-6 max-w-2xl card p-6">
      <h2 className="mb-2 text-lg font-semibold">Database not configured</h2>
      <p className="text-sm text-fg/70">
        Set <code className="rounded bg-fg/10 px-1">DATABASE_URL</code> in <code className="rounded bg-fg/10 px-1">.env.local</code>, then run{" "}
        <code className="rounded bg-fg/10 px-1">npm run db:migrate</code> and <code className="rounded bg-fg/10 px-1">npm run db:seed</code>. See the README (Neon setup).
      </p>
    </div>
  );
}
