import { NextResponse, type NextRequest } from "next/server";
import { AUTH_COOKIE, gateMode, passcodeHash, safeEqual } from "@/lib/auth";

// Every page and API route needs the passcode cookie, so a deployed copy can't spend the owner's Claude credit.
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
  if (cookie && safeEqual(cookie, await passcodeHash(process.env.APP_PASSCODE!))) return NextResponse.next();
  if (isApi) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const url = req.nextUrl.clone();
  url.pathname = "/login";
  url.search = `?next=${encodeURIComponent(req.nextUrl.pathname)}`;
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/((?!login|api/login|_next/static|_next/image|favicon.ico|icon.svg|manifest.webmanifest).*)"],
};
