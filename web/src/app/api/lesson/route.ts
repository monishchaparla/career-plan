import { z } from "zod";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { client, MODEL, STUDENT, apiError } from "@/lib/claude";

export const maxDuration = 300;

const Lesson = z.object({
  title: z.string(),
  simple: z.string().describe("5-10 short lines in plain words, no jargon left undefined"),
  analogy: z.string(),
  animation: z.array(z.object({
    title: z.string(),
    text: z.string().describe("1-2 sentences explaining this step"),
    math: z.string().describe("the formula, value or code line for this step, or empty"),
    boxes: z.array(z.object({ label: z.string(), value: z.string(), hot: z.boolean() })).describe("3-9 named values/state shown as boxes; hot = changed in this step"),
  })).describe("4-7 steps that build the idea up visually, like an animation storyboard"),
  video: z.object({ query: z.string().describe("precise YouTube search for the best explainer of exactly this topic"), why: z.string() }),
  visual: z.object({ name: z.string(), url: z.string(), embeddable: z.boolean(), why: z.string() }).describe("best interactive visualiser site for this topic (e.g. VisuAlgo, Python Tutor, CrypTool, MLU-Explain, Wokwi); embeddable only if the site is known to allow iframes"),
  read: z.array(z.object({ book: z.string(), section: z.string(), free: z.string() })).describe("syllabus textbook first, then a free/legal alternative"),
  practice: z.object({ task: z.string(), code: z.string(), language: z.string(), links: z.array(z.object({ name: z.string(), url: z.string() })) }),
  quiz: z.array(z.object({ q: z.string(), options: z.array(z.string()), answer: z.number().int(), why: z.string() })).describe("5 recall questions, mix of concept and numeric"),
  cards: z.array(z.object({ front: z.string(), back: z.string() })).describe("4-6 flashcards for spaced review"),
  sources: z.array(z.object({ type: z.string(), name: z.string(), url: z.string(), why: z.string(), score: z.number().int() })).describe("3-6 best sources, score out of 30: topic match, beginner clarity, visual, recency, cost, credibility"),
  askPrompt: z.string().describe("a ready prompt the student can send to Claude to go deeper"),
});

export async function POST(req: Request) {
  const b = (await req.json().catch(() => null)) as { topic?: string; subject?: string; unit?: string; book?: string; track?: string } | null;
  if (!b?.topic) return Response.json({ error: "Topic is required." }, { status: 400 });
  try {
    const res = await client.messages.parse({
      model: MODEL,
      max_tokens: 16000,
      output_config: { effort: "medium", format: zodOutputFormat(Lesson) },
      system: `${STUDENT}\nYou write one lesson card per topic for their app. Accuracy matters more than length. Only cite URLs you are confident exist (official sites, well-known course pages); prefer free sources. Code must run as written.`,
      messages: [{ role: "user", content: `Track: ${b.track ?? "semester"}\nSubject: ${b.subject ?? ""}\nUnit: ${b.unit ?? ""}\nSyllabus textbook: ${b.book ?? "n/a"}\nTopic: ${b.topic}\n\nWrite the lesson card.` }],
    });
    if (res.stop_reason === "refusal" || !res.parsed_output) return Response.json({ error: "Claude couldn't write this lesson. Try again." }, { status: 502 });
    return Response.json({ ...res.parsed_output, generatedAt: new Date().toISOString() });
  } catch (e) {
    return apiError(e);
  }
}
