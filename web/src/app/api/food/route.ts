import { z } from "zod";
import { apiError, generateJson } from "@/lib/ai";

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
    const est = await generateJson(Estimate, { maxTokens: 4000, parts: [
        { inlineData: { mimeType: mt, data: b.image } },
        { text: `Estimate each food item, its grams, kcal and protein. Context: Indian hostel / mess food, eggetarian. ${b.hint ? `User says: ${b.hint.slice(0, 300)}` : ""} Be honest about uncertainty.` },
    ] });
    return Response.json(est);
  } catch (e) {
    return apiError(e);
  }
}
