// Server-only Claude helpers. Import from route handlers only (never from client components):
// the key lives in web/.env.local (ANTHROPIC_API_KEY) or an `ant auth login` profile.
import Anthropic from "@anthropic-ai/sdk";

export const client = new Anthropic();
export const MODEL = "claude-opus-5-5";

export const STUDENT = `The learner: 19-year-old B.Tech CSE student, Andhra University (Visakhapatnam), semester 3-2
(OOSE, Machine Learning, Cryptography and Network Security, Cloud Computing, Embedded Systems + labs).
Goal: off-campus SDE + AI roles at top product companies, placements Aug-Oct 2027. Treat basics as unknown:
explain from first principles, simple words, one analogy, a tiny worked example, then exam-ready wording.`;

export function apiError(e: unknown) {
  if (e instanceof Anthropic.AuthenticationError) return Response.json({ error: "Claude is not connected. Add ANTHROPIC_API_KEY to web/.env.local (or run `ant auth login`), then restart the app." }, { status: 503 });
  if (e instanceof Anthropic.RateLimitError) return Response.json({ error: "Claude is busy (rate limit). Try again in a minute." }, { status: 429 });
  if (e instanceof Anthropic.BadRequestError) return Response.json({ error: `Claude rejected the request: ${e.message}` }, { status: 400 });
  if (e instanceof Anthropic.APIError) return Response.json({ error: `Claude API error ${e.status}` }, { status: 502 });
  const msg = e instanceof Error ? e.message : String(e);
  if (/authentication|api key|credentials/i.test(msg)) return Response.json({ error: "Claude is not connected. Add ANTHROPIC_API_KEY to web/.env.local, then restart the app." }, { status: 503 });
  return Response.json({ error: msg }, { status: 500 });
}

// Streams plain text deltas to the browser. Fallback routing re-runs a refused request on another model.
export function streamText(params: { system: string; messages: Anthropic.Beta.BetaMessageParam[]; effort?: "low" | "medium" | "high"; maxTokens?: number }) {
  const encoder = new TextEncoder();
  const body = new ReadableStream({
    async start(controller) {
      try {
        const stream = client.beta.messages.stream({
          model: MODEL,
          max_tokens: params.maxTokens ?? 8000,
          betas: ["server-side-fallback-2026-07-01"],
          fallbacks: "default",
          output_config: { effort: params.effort ?? "low" },
          system: params.system,
          messages: params.messages,
        });
        stream.on("text", (t) => controller.enqueue(encoder.encode(t)));
        const final = await stream.finalMessage();
        if (final.stop_reason === "refusal") controller.enqueue(encoder.encode("\n\n(Claude declined this one. Try rephrasing.)"));
      } catch (e) {
        const res = apiError(e);
        const { error } = (await res.json()) as { error: string };
        controller.enqueue(encoder.encode(`\n\n[${error}]`));
      } finally {
        controller.close();
      }
    },
  });
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
}

// Pulls the first JSON object out of a model text reply (used where server tools prevent structured outputs).
export function firstJson(text: string): unknown {
  const m = text.match(/\{[\s\S]*\}/);
  if (!m) return null;
  try { return JSON.parse(m[0]); } catch { return null; }
}
