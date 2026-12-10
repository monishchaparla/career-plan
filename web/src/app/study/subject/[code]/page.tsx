"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { Bar, Button, Card, Chip, Empty, LinkButton, PageHeader } from "@/components/ui";
import { getState, useStore } from "@/lib/store";
import { generateLesson, resolveTopic, subjectsOf, topicId, topicKey, unitDone, unitTitle, unitTopics } from "../../lib";

export default function Subject() {
  const { code } = useParams<{ code: string }>();
  const content = useStore((s) => s.content);
  const progress = useStore((s) => s.progress);
  const lessons = useStore((s) => s.lessons);
  const sub = useMemo(() => (content.subjects as unknown as ReturnType<typeof subjectsOf>).find((q) => q.code === code), [content, code]);
  const [open, setOpen] = useState<number | null>(0);
  const [job, setJob] = useState<{ unit: number; n: number; of: number; err?: string } | null>(null);
  const cancel = useRef(false);

  if (!sub) return <Empty title="Subject not found" body="It may have been replaced by a new syllabus." action={<LinkButton href="/study/semester">Back to semester</LinkButton>} />;

  async function generateUnit(ui: number) {
    if (!sub) return;
    const ids = unitTopics(sub.units[ui]).map((_, t) => topicId(sub.code, ui, t)).filter((id) => !getState().lessons[decodeURIComponent(id)]);
    cancel.current = false;
    for (let i = 0; i < ids.length; i++) {
      if (cancel.current) break;
      setJob({ unit: ui, n: i, of: ids.length });
      const r = resolveTopic(getState(), ids[i]);
      if (!r) continue;
      try { await generateLesson(r); } catch (e) { setJob({ unit: ui, n: i, of: ids.length, err: e instanceof Error ? e.message : "Failed" }); return; }
    }
    setJob(null);
  }

  return (
    <div>
      <PageHeader title={sub.name} sub={`${sub.code} · ${sub.book}`} back={{ href: "/study/semester", label: "Semester" }} />
      <ul className="flex flex-col gap-3">
        {sub.units.map((u, ui) => {
          const topics = unitTopics(u);
          const done = unitDone(progress, sub.code, ui, u);
          const isOpen = open === ui;
          const cached = topics.filter((_, t) => lessons[`${sub.code}~${ui}~${t}`]).length;
          const running = job?.unit === ui;
          const doneN = topics.filter((_, t) => progress[topicKey(sub.code, ui, t, u)]).length;
          return (
            <li key={ui}>
              <Card className="p-0">
                <button type="button" onClick={() => setOpen(isOpen ? null : ui)} aria-expanded={isOpen} className="flex min-h-11 w-full items-center justify-between gap-3 p-4 text-left">
                  <span className="min-w-0"><span className="block text-[13px] text-muted">Unit {ui + 1}</span><span className="block font-medium">{unitTitle(u)}</span></span>
                  <span className="flex items-center gap-2">{done ? <Chip tone="ok">Done</Chip> : <span className="text-[13px] text-muted">{doneN}/{topics.length}</span>}<span aria-hidden>{isOpen ? "▾" : "▸"}</span></span>
                </button>
                {isOpen && (
                  <div className="border-t border-line p-4">
                    <ul className="flex flex-col gap-1">
                      {topics.map((t, ti) => (
                        <li key={ti}>
                          <Link href={`/study/lesson/${topicId(sub.code, ui, ti)}`} className="flex min-h-11 items-center justify-between gap-3 rounded-xl px-2 hover:bg-soft">
                            <span className="min-w-0 text-[15px]">{t}</span>
                            <span className="flex flex-none items-center gap-2 text-[13px] text-muted">{lessons[`${sub.code}~${ui}~${ti}`] && <span>Lesson ready</span>}{progress[topicKey(sub.code, ui, ti, u)] && <Chip tone="ok">Done</Chip>}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                    <div className="mt-3">
                      {running ? (
                        <div>
                          <p className="text-sm" aria-live="polite">Writing lesson {Math.min(job.n + 1, job.of)} of {job.of}…</p>
                          <Bar value={job.n} max={job.of} className="mt-2" />
                          {job.err ? <p className="mt-2 text-sm text-bad">{job.err}</p> : null}
                          <div className="mt-2 flex gap-2">
                            {job.err && <Button onClick={() => generateUnit(ui)}>Retry</Button>}
                            <Button variant="ghost" onClick={() => { cancel.current = true; setJob(null); }}>Cancel</Button>
                          </div>
                        </div>
                      ) : cached === topics.length ? (
                        <p className="text-[13px] text-muted">All {topics.length} lessons are ready.</p>
                      ) : (
                        <Button onClick={() => generateUnit(ui)}>Generate all lessons for this unit ({topics.length - cached})</Button>
                      )}
                    </div>
                  </div>
                )}
              </Card>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
