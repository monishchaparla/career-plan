import { NextResponse } from "next/server";
import { AUTH_COOKIE, gateMode, passcodeHash, safeEqual } from "@/lib/auth";

export async function POST(req: Request) {
  if (gateMode() !== "passcode") return NextResponse.json({ error: "Passcode login is not enabled on this server." }, { status: 400 });
  const b = (await req.json().catch(() => null)) as { passcode?: string } | null;
  const given = String(b?.passcode ?? "").slice(0, 200);
  const [want, got] = await Promise.all([passcodeHash(process.env.APP_PASSCODE!), passcodeHash(given)]);
  if (!given || !safeEqual(want, got)) {
    await new Promise((r) => setTimeout(r, 800)); // slow down guessing
    return NextResponse.json({ error: "Wrong passcode." }, { status: 401 });
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set(AUTH_COOKIE, want, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 365 });
  return res;
}
