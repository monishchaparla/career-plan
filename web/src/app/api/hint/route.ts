import { STUDENT, streamText } from "@/lib/claude";

// Graded DSA help: level 1 = nudge, 2 = approach, 3 = pseudocode, 4 = full solution with explanation.
export async function POST(req: Request) {
  const b = (await req.json().catch(() => null)) as { title?: string; content?: string; level?: number; attempt?: string; language?: string } | null;
  if (!b?.title) return Response.json({ error: "Problem title is required." }, { status: 400 });
  const level = Math.min(4, Math.max(1, Number(b.level) || 1));
  const asks = {
    1: "Give ONE short nudge (2-3 sentences) toward the key insight. No algorithm name if it gives it away, no code.",
    2: "Explain the approach and the pattern it belongs to, with the reasoning and time/space complexity. No code.",
    3: "Give clear pseudocode and walk it on a small example input. No real code yet.",
    4: `Give the full solution in ${b.language || "C++"} with comments, complexity, edge cases, and how to recognise this pattern next time.`,
  } as const;
  const system = `${STUDENT}\nYou are a patient DSA coach. The student solves on LeetCode themselves; you only coach.`;
  const user = `Problem: ${b.title}\n\n${(b.content ?? "").slice(0, 8000)}\n\n${b.attempt ? `My attempt / where I'm stuck:\n${b.attempt.slice(0, 6000)}\n\n` : ""}${asks[level as 1 | 2 | 3 | 4]}`;
  return streamText({ system, messages: [{ role: "user", content: user }], effort: level >= 3 ? "medium" : "low" });
}
