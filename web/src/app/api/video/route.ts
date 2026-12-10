import { client, MODEL, apiError, firstJson } from "@/lib/claude";

export const maxDuration = 120;

// Finds one real, embeddable YouTube video for a query using Claude's web search (no invented ids).
export async function POST(req: Request) {
  const b = (await req.json().catch(() => null)) as { query?: string; kind?: "lesson" | "exercise" } | null;
  const query = (b?.query ?? "").trim().slice(0, 200);
  if (!query) return Response.json({ error: "Query is required." }, { status: 400 });
  const rules = b?.kind === "exercise"
    ? "an exercise technique/form video from a qualified coach or physio channel, under 10 minutes"
    : "the clearest beginner explainer of exactly this topic from a reputable educator (university, NPTEL, well-known teacher)";
  try {
    const res = await client.messages.create({
      model: MODEL,
      max_tokens: 4000,
      output_config: { effort: "low" },
      tools: [{ type: "web_search_20260209", name: "web_search", max_uses: 4, allowed_domains: ["youtube.com"] }],
      messages: [{ role: "user", content: `Find ${rules} for: "${query}". Use web search. Reply with ONLY JSON: {"youtubeId":"<11-char id from a youtube.com/watch?v= URL you actually found>","title":"...","channel":"..."}. If none found reply {"youtubeId":""}.` }],
    });
    const text = res.content.filter((c) => c.type === "text").map((c) => (c as { text: string }).text).join("");
    const j = firstJson(text) as { youtubeId?: string; title?: string; channel?: string } | null;
    const id = j?.youtubeId ?? "";
    if (!/^[A-Za-z0-9_-]{11}$/.test(id)) return Response.json({ error: "No suitable video found yet." }, { status: 404 });
    return Response.json({ youtubeId: id, title: j?.title ?? "", channel: j?.channel ?? "" });
  } catch (e) {
    return apiError(e);
  }
}
