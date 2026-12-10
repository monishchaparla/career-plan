// Single-user passcode gate. The cookie holds SHA-256(APP_PASSCODE), never the passcode itself.
export const AUTH_COOKIE = "app_auth";

export async function passcodeHash(passcode: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`tracker:${passcode}`));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

export function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

// Visitors without the owner cookie get the whole app as a demo; only the routes that spend the Gemini key stay owner-only.
export const DEMO_COOKIE = "demo";
export function guestAllowed(pathname: string): boolean {
  return !pathname.startsWith("/api/") || pathname === "/api/leetcode" || pathname === "/api/video";
}

// Open only in local development without a passcode; production without one is locked (fail closed).
export function gateMode(): "open" | "locked" | "passcode" {
  if (process.env.APP_PASSCODE) return "passcode";
  return process.env.NODE_ENV === "production" ? "locked" : "open";
}

// Google sign-in: claims come from Google's tokeninfo endpoint for the ID token the browser received.
export type GoogleClaims = { aud?: string; iss?: string; email?: string; email_verified?: string | boolean; exp?: string };
// Returns null when the token belongs to this app and an allowed, verified email; else the reason it fails.
export function checkGoogleClaims(c: GoogleClaims, clientId: string, allowed: string, now = Date.now()): string | null {
  if (!clientId || c.aud !== clientId) return "Token is for a different app.";
  if (c.iss !== "accounts.google.com" && c.iss !== "https://accounts.google.com") return "Token is not from Google.";
  if (String(c.email_verified) !== "true") return "Email is not verified.";
  if (!c.exp || Number(c.exp) * 1000 < now) return "Sign-in expired. Try again.";
  const list = allowed.split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
  if (!c.email || !list.includes(c.email.toLowerCase())) return "This Google account is not allowed.";
  return null;
}
