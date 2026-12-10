import { NextResponse } from "next/server";
import { AUTH_COOKIE, checkGoogleClaims, gateMode, passcodeHash, type GoogleClaims } from "@/lib/auth";

// "Sign in with Google": verifies the ID token with Google, checks the email allowlist, then sets the same cookie as the passcode login.
export async function POST(req: Request) {
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? "";
  if (gateMode() !== "passcode" || !clientId) return NextResponse.json({ error: "Google sign-in is not set up on this server." }, { status: 400 });
  const b = (await req.json().catch(() => null)) as { credential?: string } | null;
  const token = String(b?.credential ?? "");
  if (!/^[\w-]+\.[\w-]+\.[\w-]+$/.test(token) || token.length > 4096) return NextResponse.json({ error: "Bad Google token." }, { status: 400 });
  const r = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(token)}`, { cache: "no-store" }).catch(() => null);
  if (!r?.ok) return NextResponse.json({ error: "Google could not verify this sign-in." }, { status: 401 });
  const why = checkGoogleClaims((await r.json()) as GoogleClaims, clientId, process.env.ALLOWED_EMAILS ?? "");
  if (why) return NextResponse.json({ error: why }, { status: 403 });
  const res = NextResponse.json({ ok: true });
  res.cookies.set(AUTH_COOKIE, await passcodeHash(process.env.APP_PASSCODE!), { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 365 });
  return res;
}
