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

// Open only in local development without a passcode; production without one is locked (fail closed).
export function gateMode(): "open" | "locked" | "passcode" {
  if (process.env.APP_PASSCODE) return "passcode";
  return process.env.NODE_ENV === "production" ? "locked" : "open";
}
