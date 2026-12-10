// Client helpers for calling the app's own API routes.

// POSTs JSON and streams the plain-text reply, calling onText with the text so far.
export async function streamPost(url: string, body: unknown, onText: (full: string) => void, signal?: AbortSignal): Promise<string> {
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal });
  if (!res.ok || !res.body) {
    const j = await res.json().catch(() => ({ error: `Request failed (${res.status})` }));
    throw new Error((j as { error?: string }).error ?? `Request failed (${res.status})`);
  }
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let full = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    full += dec.decode(value, { stream: true });
    onText(full);
  }
  return full;
}

// POSTs JSON (or FormData) and returns parsed JSON, throwing the route's error message on failure.
export async function postJson<T>(url: string, body: unknown): Promise<T> {
  const isForm = typeof FormData !== "undefined" && body instanceof FormData;
  const res = await fetch(url, { method: "POST", body: isForm ? (body as FormData) : JSON.stringify(body), headers: isForm ? undefined : { "Content-Type": "application/json" } });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((j as { error?: string }).error ?? `Request failed (${res.status})`);
  return j as T;
}
