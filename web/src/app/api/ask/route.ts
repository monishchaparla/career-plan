import { STUDENT, streamText } from "@/lib/claude";

type Msg = { role: "user" | "assistant"; content: string };

// Doubt chat: the client sends the conversation plus optional context (current topic, DSA problem, etc.).
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { messages?: Msg[]; context?: string } | null;
  const messages = (body?.messages ?? []).filter((m) => (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content.trim()).slice(-30);
  if (!messages.length || messages[0].role !== "user") return Response.json({ error: "Send at least one question." }, { status: 400 });
  const system = `${STUDENT}
You are their personal tutor inside their study app. Answer the doubt directly, then the why.
- Coding or DSA problem: give the idea and a hint first; show full code only if they ask for it or are stuck after hints.
- Theory: definition in one line, intuition, tiny example, then the 10-mark exam version if relevant.
- Keep answers tight; use short headings and code blocks where they help.
${body?.context ? `\nWhat they are looking at right now:\n${String(body.context).slice(0, 12000)}` : ""}`;
  return streamText({ system, messages, effort: "low" });
}
