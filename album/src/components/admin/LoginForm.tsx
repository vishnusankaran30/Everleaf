"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export function LoginForm() {
  const router = useRouter();
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErr("");
    const res = await fetch("/api/admin/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password: pw }) });
    if (res.ok) { router.replace("/admin"); router.refresh(); return; }
    setErr((await res.json().catch(() => ({}))).error ?? "Sign in failed");
    setBusy(false);
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div>
        <label className="label" htmlFor="pw">Password</label>
        <input id="pw" type="password" autoComplete="current-password" autoFocus required className="field" value={pw} onChange={(e) => setPw(e.target.value)} />
      </div>
      {err && <p role="alert" className="text-sm text-[#f0707e]">{err}</p>}
      <button className="btn-primary min-h-11 w-full" disabled={busy || !pw}>{busy ? "Signing in…" : "Sign in"}</button>
    </form>
  );
}
