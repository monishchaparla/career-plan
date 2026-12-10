// Server-only AI helpers (Google Gemini, free tier). Import from route handlers only, never from client components.
// The key lives in web/.env.local (GEMINI_API_KEY) locally and in Vercel env vars when deployed.
import { z } from "zod";

const BASE = "https://generativelanguage.googleapis.com/v1beta/models";
// Tried in order: a model that is retired (404), overloaded (503) or out of free quota (429) falls through to the next.
const MODELS = [process.env.GEMINI_MODEL, "gemini-flash-latest", "gemini-3.5-flash", "gemini-flash-lite-latest"].filter(Boolean) as string[];

export const STUDENT = `The learner: 19-year-old B.Tech CSE student, Andhra University (Visakhapatnam), semester 3-2
(OOSE, Machine Learning, Cryptography and Network Security, Cloud Computing, Embedded Systems + labs).
Goal: off-campus SDE + AI roles at top product companies, placements Aug-Oct 2027. Treat basics as unknown:
explain from first principles, simple words, one analogy, a tiny worked example, then exam-ready wording.`;

export type Msg = { role: "user" | "assistant"; content: string };
export type Part = { text: string } | { inlineData: { mimeType: string; data: string } };

export class AiError extends Error {
  constructor(message: string, public status: number) { super(message); }
}

const NO_KEY = "AI is not connected. Add GEMINI_API_KEY to web/.env.local (free key from aistudio.google.com), then restart the app.";

export function apiError(e: unknown) {
  if (e instanceof AiError) return Response.json({ error: e.message }, { status: e.status });
  return Response.json({ error: e instanceof Error ? e.message : String(e) }, { status: 500 });
}

async function call(method: "generateContent" | "streamGenerateContent", body: object): Promise<Response> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new AiError(NO_KEY, 503);
  let last = 0;
  for (const model of MODELS) {
    const r = await fetch(`${BASE}/${model}:${method}${method === "streamGenerateContent" ? "?alt=sse" : ""}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify(body),
      cache: "no-store",
    });
    if (r.ok) return r;
    if ([404, 429, 503].includes(r.status)) { last = r.status; continue; }
    const detail = ((await r.json().catch(() => null)) as { error?: { message?: string } } | null)?.error?.message ?? "";
    if (/api key/i.test(detail) || r.status === 401 || r.status === 403) throw new AiError(`Gemini rejected the key. Check GEMINI_API_KEY. (${detail})`, 503);
    throw new AiError(`Gemini error ${r.status}: ${detail}`, 502);
  }
  if (last === 429) throw new AiError("Free AI limit reached for now. Try again in a minute (or tomorrow if the daily quota is used up).", 429);
  if (last === 503) throw new AiError("Gemini is overloaded right now. Try again in a minute.", 503);
  throw new AiError("No Gemini model available. Set GEMINI_MODEL in env to a current model name.", 502);
}

const contents = (messages: Msg[]) => messages.map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] }));
type Candidate = { candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] }; finishReason?: string }[] };
const textOf = (j: Candidate) => (j.candidates?.[0]?.content?.parts ?? []).filter((p) => !p.thought).map((p) => p.text ?? "").join("");

// Streams plain text to the browser. Errors are appended as "[message]" so the chat shows them.
export function streamText(params: { system: string; messages: Msg[]; maxTokens?: number }) {
  const encoder = new TextEncoder();
  const body = new ReadableStream({
    async start(controller) {
      try {
        const r = await call("streamGenerateContent", {
          systemInstruction: { parts: [{ text: params.system }] },
          contents: contents(params.messages),
          generationConfig: { maxOutputTokens: params.maxTokens ?? 8000 },
        });
        const reader = r.body!.pipeThrough(new TextDecoderStream()).getReader();
        let buf = "";
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          buf += value;
          const lines = buf.split("\n");
          buf = lines.pop() ?? "";
          for (const line of lines) {
            if (!line.startsWith("data:")) continue;
            const j = JSON.parse(line.slice(5)) as Candidate;
            const t = textOf(j);
            if (t) controller.enqueue(encoder.encode(t));
            if (j.candidates?.[0]?.finishReason === "SAFETY") controller.enqueue(encoder.encode("\n\n(The AI declined this one. Try rephrasing.)"));
          }
        }
      } catch (e) {
        controller.enqueue(encoder.encode(`\n\n[${e instanceof Error ? e.message : String(e)}]`));
      } finally {
        controller.close();
      }
    },
  });
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
}

// One structured reply, validated against the zod schema.
export async function generateJson<T extends z.ZodType>(schema: T, params: { system?: string; parts: Part[]; maxTokens?: number }): Promise<z.infer<T>> {
  const jsonSchema = z.toJSONSchema(schema) as Record<string, unknown>;
  delete jsonSchema.$schema;
  const r = await call("generateContent", {
    ...(params.system ? { systemInstruction: { parts: [{ text: params.system }] } } : {}),
    contents: [{ role: "user", parts: params.parts }],
    generationConfig: { responseMimeType: "application/json", responseJsonSchema: jsonSchema, maxOutputTokens: params.maxTokens ?? 16000 },
  });
  const text = textOf((await r.json()) as Candidate);
  let raw: unknown;
  try { raw = JSON.parse(text); } catch { throw new AiError("The AI reply was cut off or not valid JSON. Try again.", 502); }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) throw new AiError("The AI reply did not match the expected shape. Try again.", 502);
  return parsed.data;
}
