"use client";
import { useEffect, useRef, useState } from "react";
import { Button, Card, Field, inputCls } from "@/components/ui";

const GOOGLE_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? "";
type Gsi = { accounts: { id: { initialize(o: object): void; renderButton(el: HTMLElement, o: object): void } } };

// Same-origin only: blocks //evil and /\evil.
function goNext() {
  const next = new URLSearchParams(location.search).get("next") ?? "/";
  let dest = "/";
  try { const u = new URL(next, location.origin); if (u.origin === location.origin) dest = u.pathname + u.search + u.hash; } catch {}
  location.href = dest;
}

export default function Login() {
  const gbtn = useRef<HTMLDivElement>(null);
  const [passcode, setPasscode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError("");
    const res = await fetch("/api/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ passcode }) });
    if (res.ok) goNext();
    else {
      setError(((await res.json().catch(() => ({}))) as { error?: string }).error ?? "Sign-in failed.");
      setBusy(false);
    }
  }
  // Google Identity Services renders its own button and hands back an ID token, which the server verifies.
  useEffect(() => {
    if (!GOOGLE_ID) return;
    const s = document.createElement("script");
    s.src = "https://accounts.google.com/gsi/client";
    s.async = true;
    s.onload = () => {
      const g = (window as unknown as { google?: Gsi }).google;
      if (!g || !gbtn.current) return;
      g.accounts.id.initialize({ client_id: GOOGLE_ID, callback: async ({ credential }: { credential: string }) => {
        setError("");
        const res = await fetch("/api/login/google", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ credential }) });
        if (res.ok) goNext();
        else setError(((await res.json().catch(() => ({}))) as { error?: string }).error ?? "Google sign-in failed.");
      } });
      g.accounts.id.renderButton(gbtn.current, { theme: "outline", size: "large", width: 320, text: "signin_with" });
    };
    document.head.appendChild(s);
    return () => s.remove();
  }, []);

  return (
    <div className="mx-auto mt-16 max-w-sm">
      <h1 className="text-2xl font-semibold">Sign in</h1>
      <p className="mt-1 text-sm text-muted">{GOOGLE_ID ? "Sign in with your Google account, or use the passcode." : "Enter your app passcode."} You stay signed in on this device.</p>
      {GOOGLE_ID && <div ref={gbtn} className="mt-4 flex min-h-11 justify-center" />}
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
