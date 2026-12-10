import { z } from "zod";
import { apiError, generateJson } from "@/lib/ai";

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
  const imgType = ["image/png", "image/jpeg", "image/webp", "image/gif"].includes(file.type) ? file.type : null;
  if (!isPdf && !imgType) return Response.json({ error: "Use a PDF, PNG, JPG or WEBP file." }, { status: 415 });
  try {
    const out = await generateJson(Syllabus, { maxTokens: 32000, parts: [
          { inlineData: { mimeType: isPdf ? "application/pdf" : imgType!, data } },
          { text: `Extract the syllabus for ${semester} only (ignore other semesters). Split every unit into teachable topics in syllabus order. If this is an exam timetable or academic calendar, fill exams. Copy textbook names exactly.` },
    ] });
    return Response.json(out);
  } catch (e) {
    return apiError(e);
  }
}
