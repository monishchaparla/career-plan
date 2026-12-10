import { z } from "zod";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { client, MODEL, apiError } from "@/lib/claude";

export const maxDuration = 300;

const Syllabus = z.object({
  subjects: z.array(z.object({
    code: z.string(), name: z.string().describe("short name, e.g. CNS"), fullName: z.string(), book: z.string(),
    units: z.array(z.object({ title: z.string(), topics: z.array(z.string()).describe("teachable topics, each 15-40 min") })),
  })),
  exams: z.array(z.object({ subj: z.string(), date: z.string().describe("YYYY-MM-DD, empty if unknown") })),
  notes: z.string(),
});

// Reads an uploaded syllabus / timetable / exam calendar (PDF or image) and returns subjects -> units -> topics.
export async function POST(req: Request) {
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  const semester = String(form?.get("semester") ?? "the current semester");
  if (!(file instanceof File)) return Response.json({ error: "Attach a PDF or image." }, { status: 400 });
  if (file.size > 30 * 1024 * 1024) return Response.json({ error: "File is over 30 MB." }, { status: 413 });
  const data = Buffer.from(await file.arrayBuffer()).toString("base64");
  const isPdf = file.type === "application/pdf";
  const imgType = ["image/png", "image/jpeg", "image/webp", "image/gif"].includes(file.type) ? (file.type as "image/png" | "image/jpeg" | "image/webp" | "image/gif") : null;
  if (!isPdf && !imgType) return Response.json({ error: "Use a PDF, PNG, JPG or WEBP file." }, { status: 415 });
  try {
    const res = await client.messages.parse({
      model: MODEL,
      max_tokens: 32000,
      output_config: { effort: "medium", format: zodOutputFormat(Syllabus) },
      messages: [{
        role: "user",
        content: [
          isPdf ? { type: "document", source: { type: "base64", media_type: "application/pdf", data } } : { type: "image", source: { type: "base64", media_type: imgType!, data } },
          { type: "text", text: `Extract the syllabus for ${semester} only (ignore other semesters). Split every unit into teachable topics in syllabus order. If this is an exam timetable or academic calendar, fill exams. Copy textbook names exactly.` },
        ],
      }],
    });
    if (!res.parsed_output) return Response.json({ error: "Couldn't read that file. Try a clearer copy." }, { status: 502 });
    return Response.json(res.parsed_output);
  } catch (e) {
    return apiError(e);
  }
}
