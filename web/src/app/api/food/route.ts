import { z } from "zod";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { client, MODEL, apiError } from "@/lib/claude";

const Estimate = z.object({
  items: z.array(z.object({ name: z.string(), grams: z.number(), kcal: z.number(), protein: z.number() })),
  kcal: z.number(), protein: z.number(),
  confidence: z.enum(["low", "medium", "high"]), note: z.string(),
});

// Estimates calories and protein from a plate photo (Indian hostel food context).
export async function POST(req: Request) {
  const b = (await req.json().catch(() => null)) as { image?: string; mediaType?: string; hint?: string } | null;
  const types = ["image/png", "image/jpeg", "image/webp"] as const;
  const mt = types.find((t) => t === b?.mediaType);
  if (!b?.image || !mt) return Response.json({ error: "Send a PNG, JPG or WEBP photo." }, { status: 400 });
  if (b.image.length > 7_000_000) return Response.json({ error: "Photo is too large; take it at lower resolution." }, { status: 413 });
  try {
    const res = await client.messages.parse({
      model: MODEL,
      max_tokens: 4000,
      output_config: { effort: "low", format: zodOutputFormat(Estimate) },
      messages: [{ role: "user", content: [
        { type: "image", source: { type: "base64", media_type: mt, data: b.image } },
        { type: "text", text: `Estimate each food item, its grams, kcal and protein. Context: Indian hostel / mess food, eggetarian. ${b.hint ? `User says: ${b.hint.slice(0, 300)}` : ""} Be honest about uncertainty.` },
      ] }],
    });
    if (!res.parsed_output) return Response.json({ error: "Couldn't estimate this photo." }, { status: 502 });
    return Response.json(res.parsed_output);
  } catch (e) {
    return apiError(e);
  }
}
