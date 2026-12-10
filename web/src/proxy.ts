import { NextResponse, type NextRequest } from "next/server";
import { AUTH_COOKIE, DEMO_COOKIE, gateMode, guestAllowed, passcodeHash, safeEqual } from "@/lib/auth";

// The owner's cookie (passcode or Google sign-in) unlocks the AI routes; without it the app runs as a public demo.
export async function proxy(req: NextRequest) {
  const mode = gateMode();
  if (mode === "open") return NextResponse.next();
  const isApi = req.nextUrl.pathname.startsWith("/api/");
  if (mode === "locked") {
    return isApi
      ? NextResponse.json({ error: "Server not configured: set APP_PASSCODE." }, { status: 503 })
      : new NextResponse("Set the APP_PASSCODE environment variable to use this app.", { status: 503 });
  }
  const cookie = req.cookies.get(AUTH_COOKIE)?.value ?? "";
  if (cookie && safeEqual(cookie, await passcodeHash(process.env.APP_PASSCODE!))) {
    const res = NextResponse.next();
    if (req.cookies.has(DEMO_COOKIE)) res.cookies.delete(DEMO_COOKIE);
    return res;
  }
  // Everyone else gets the app as a public demo: all pages and non-AI routes, never the routes that spend the Gemini key.
  if (!guestAllowed(req.nextUrl.pathname)) {
    return NextResponse.json({ error: "AI features are turned off in the public demo." }, { status: 403 });
  }
  const res = NextResponse.next();
  // Readable by the page only to show the demo banner; it grants nothing.
  if (!isApi && !req.cookies.has(DEMO_COOKIE)) res.cookies.set(DEMO_COOKIE, "1", { sameSite: "lax", path: "/" });
  return res;
}

export const config = {
  matcher: ["/((?!login|api/login|_next/static|_next/image|favicon.ico|icon.svg|manifest.webmanifest).*)"],
};
