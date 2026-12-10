export const maxDuration = 30;

// Finds one real YouTube video for a query by reading YouTube's own search results (no key, no invented ids).
// shortcut: parses the public results page, which YouTube can change; upgrade to YouTube Data API v3 (free key) if it breaks.
export async function POST(req: Request) {
  const b = (await req.json().catch(() => null)) as { query?: string; kind?: "lesson" | "exercise" } | null;
  const query = (b?.query ?? "").trim().slice(0, 200);
  if (!query) return Response.json({ error: "Query is required." }, { status: 400 });
  const q = b?.kind === "exercise" ? `${query} proper form technique` : `${query} explained`;
  try {
    const html = await fetch(`https://www.youtube.com/results?search_query=${encodeURIComponent(q)}&hl=en`, {
      headers: { "Accept-Language": "en", "User-Agent": "Mozilla/5.0" }, cache: "no-store",
    }).then((r) => r.text());
    const ids = [...new Set([...html.matchAll(/"videoRenderer":\{"videoId":"([A-Za-z0-9_-]{11})"/g)].map((m) => m[1]))].slice(0, 3);
    for (const id of ids) {
      // oEmbed answers only for public, embeddable videos.
      const o = await fetch(`https://www.youtube.com/oembed?format=json&url=https://www.youtube.com/watch?v=${id}`, { cache: "no-store" });
      if (!o.ok) continue;
      const j = (await o.json()) as { title?: string; author_name?: string };
      return Response.json({ youtubeId: id, title: j.title ?? "", channel: j.author_name ?? "" });
    }
    return Response.json({ error: "No suitable video found yet." }, { status: 404 });
  } catch {
    return Response.json({ error: "Couldn't reach YouTube. Try again." }, { status: 502 });
  }
}
