"use client";
import { useState } from "react";
import { Button, Card, Field, inputCls } from "@/components/ui";

export default function Login() {
  const [passcode, setPasscode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError("");
    const res = await fetch("/api/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ passcode }) });
    if (res.ok) {
      const next = new URLSearchParams(location.search).get("next") ?? "/";
      let dest = "/";
      try { const u = new URL(next, location.origin); if (u.origin === location.origin) dest = u.pathname + u.search + u.hash; } catch {} // same-origin only: blocks //evil and /\evil
      location.href = dest;
    } else {
      setError(((await res.json().catch(() => ({}))) as { error?: string }).error ?? "Sign-in failed.");
      setBusy(false);
    }
  }
  return (
    <div className="mx-auto mt-16 max-w-sm">
      <h1 className="text-2xl font-semibold">Sign in</h1>
      <p className="mt-1 text-sm text-muted">Enter your app passcode. You stay signed in on this device.</p>
      <Card className="mt-4">
        <form onSubmit={submit} className="flex flex-col gap-3">
          <Field label="Passcode"><input type="password" autoComplete="current-password" required value={passcode} onChange={(e) => setPasscode(e.target.value)} className={inputCls} /></Field>
          {error && <p className="text-sm text-bad" role="alert">{error}</p>}
          <Button variant="primary" disabled={busy}>{busy ? "Checking…" : "Sign in"}</Button>
        </form>
      </Card>
    </div>
  );
}
