// Fetches public problem details from LeetCode's GraphQL endpoint (server-side, so no CORS).
// shortcut: unofficial endpoint, may change without notice; the app falls back to manual entry if it fails.
const QUERY = `query q($titleSlug: String!) { question(titleSlug: $titleSlug) { title titleSlug difficulty content isPaidOnly hints topicTags { name } } }`;

const strip = (html: string) =>
  html.replace(/<(br|\/p|\/li|\/pre)\s*\/?>/gi, "\n").replace(/<li>/gi, "• ").replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&")
    .replace(/\n{3,}/g, "\n\n").trim();

export async function GET(req: Request) {
  const raw = new URL(req.url).searchParams.get("slug") ?? "";
  const slug = raw.replace(/^https?:\/\/leetcode\.com\/problems\//, "").replace(/\/.*$/, "").toLowerCase();
  if (!/^[a-z0-9-]{1,100}$/.test(slug)) return Response.json({ error: "Give a LeetCode problem link or slug, e.g. two-sum." }, { status: 400 });
  try {
    const r = await fetch("https://leetcode.com/graphql", {
      method: "POST",
      headers: { "Content-Type": "application/json", Referer: `https://leetcode.com/problems/${slug}/` },
      body: JSON.stringify({ query: QUERY, variables: { titleSlug: slug } }),
      cache: "no-store",
    });
    const j = (await r.json()) as { data?: { question?: { title: string; titleSlug: string; difficulty: string; content: string | null; isPaidOnly: boolean; hints: string[]; topicTags: { name: string }[] } | null } };
    const q = j.data?.question;
    if (!q) return Response.json({ error: "Problem not found on LeetCode." }, { status: 404 });
    return Response.json({
      slug: q.titleSlug, title: q.title, difficulty: q.difficulty, paid: q.isPaidOnly,
      content: q.content ? strip(q.content) : "Premium problem: open it on LeetCode.",
      hints: (q.hints ?? []).map(strip), tags: q.topicTags.map((t) => t.name),
    });
  } catch {
    return Response.json({ error: "Couldn't reach LeetCode. Add the problem by hand." }, { status: 502 });
  }
}
