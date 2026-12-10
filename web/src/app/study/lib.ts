"use client";
// Study helpers shared by the /study pages: syllabus shape, topic ids, progress keys, lesson generation.
import { postJson } from "@/lib/api";
import { setState, today, type AppState, type Lesson, type ReviewCard } from "@/lib/store";

export type Unit = string | { title: string; topics: string[] };
export type Subject = { code: string; name: string; book: string; units: Unit[] };
export type Exam = { subj: string; date: string };
export type Roadmap = { phase: string; items: string[] }[];

export const subjectsOf = (s: AppState) => s.content.subjects as unknown as Subject[];
export const examsOf = (s: AppState) => ((s.settings as unknown as { exams?: Exam[] }).exams ?? []);
export const unitTitle = (u: Unit) => (typeof u === "string" ? u : u.title);
export const unitTopics = (u: Unit) => (typeof u === "string" ? [u] : u.topics.length ? u.topics : [u.title]);
export const topicId = (code: string, u: number, t: number) => encodeURIComponent(`${code}~${u}~${t}`);
export const careerId = (p: number, i: number) => encodeURIComponent(`career~${p}~${i}`);

// Progress key for a topic: string units are tracked as a whole unit.
export const topicKey = (code: string, ui: number, ti: number, u: Unit) => (typeof u === "string" ? `${code}:${ui}` : `${code}:${ui}:${ti}`);
export const unitDone = (p: Record<string, boolean>, code: string, ui: number, u: Unit) =>
  typeof u === "string" ? !!p[`${code}:${ui}`] : u.topics.length ? u.topics.every((_, t) => p[`${code}:${ui}:${t}`]) : !!p[`${code}:${ui}`];

export type Resolved = { id: string; title: string; subject: string; code: string; unit: string; book: string; track: "semester" | "career"; doneKey: string; back: { href: string; label: string } };

export function resolveTopic(s: AppState, rawId: string): Resolved | null {
  const [a, b, c] = decodeURIComponent(rawId).split("~");
  const x = Number(b), y = Number(c);
  if (!Number.isInteger(x) || !Number.isInteger(y)) return null;
  const id = decodeURIComponent(rawId);
  if (a === "career") {
    const road = s.content.roadmap as unknown as Roadmap;
    const item = road[x]?.items[y];
    if (!item) return null;
    return { id, title: item, subject: "Career growth", code: "CAREER", unit: road[x].phase, book: "", track: "career", doneKey: `road:${x}:${y}`, back: { href: "/study/career", label: "Career growth" } };
  }
  const sub = subjectsOf(s).find((q) => q.code === a);
  const unit = sub?.units[x];
  if (!sub || unit === undefined) return null;
  const title = unitTopics(unit)[y];
  if (title === undefined) return null;
  return { id, title, subject: sub.name, code: sub.code, unit: unitTitle(unit), book: sub.book, track: "semester", doneKey: topicKey(sub.code, x, y, unit), back: { href: `/study/subject/${sub.code}`, label: sub.name } };
}

export type Next = { id: string; title: string; sub: string };
// Next not-done topics across subjects (round-robin so one subject does not hog the list).
export function nextTopics(s: AppState, n: number): Next[] {
  const per = subjectsOf(s).map((sub) => {
    const out: Next[] = [];
    sub.units.forEach((u, ui) => unitTopics(u).forEach((t, ti) => { if (!s.progress[topicKey(sub.code, ui, ti, u)]) out.push({ id: topicId(sub.code, ui, ti), title: t, sub: sub.name }); }));
    return out;
  });
  const res: Next[] = [];
  for (let i = 0; res.length < n && per.some((l) => l.length > i); i++) for (const l of per) if (l[i] && res.length < n) res.push(l[i]);
  return res;
}

// File name of a Claude-written lesson in public/lessons/, keyed by topic title so syllabus re-uploads keep matching.
export const lessonSlug = (title: string) => title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80);

type LessonJson = Lesson & { cards?: { front: string; back: string }[] };
// Uses the Claude-written lesson when one exists, else asks the free AI; caches it and queues its flashcards.
export async function generateLesson(r: Resolved, opts: { fresh?: boolean } = {}): Promise<void> {
  const pre = opts.fresh ? null : await fetch(`/lessons/${lessonSlug(r.title)}.json`).then((x) => (x.ok ? (x.json() as Promise<LessonJson>) : null)).catch(() => null);
  const j = pre ?? await postJson<LessonJson>("/api/lesson", { topic: r.title, subject: r.subject, unit: r.unit, book: r.book, track: r.track });
  setState((d) => {
    d.lessons[r.id] = { ...j, topicId: r.id };
    (j.cards ?? []).forEach((c, i) => {
      const cid = `${r.id}#${i}`;
      if (!d.review.some((x) => x.id === cid)) d.review.push({ id: cid, front: c.front, back: c.back, subject: r.code, due: today(), interval: 0, ease: 2.5 } satisfies ReviewCard);
    });
  });
}
