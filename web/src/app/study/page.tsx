"use client";
import Link from "next/link";
import { useMemo } from "react";
import { Bar, Card, PageHeader, Section } from "@/components/ui";
import { today, useStore } from "@/lib/store";
import { nextTopics, subjectsOf, unitDone, type Roadmap } from "./lib";

export default function StudyHome() {
  const content = useStore((s) => s.content);
  const progress = useStore((s) => s.progress);
  const review = useStore((s) => s.review);
  const lessons = useStore((s) => s.lessons);
  const state = useStore((s) => s);

  const { done, total } = useMemo(() => {
    let d = 0, t = 0;
    for (const sub of content.subjects as unknown as ReturnType<typeof subjectsOf>) sub.units.forEach((u, i) => { t++; if (unitDone(progress, sub.code, i, u)) d++; });
    return { done: d, total: t };
  }, [content, progress]);
  const road = useMemo(() => {
    const r = content.roadmap as unknown as Roadmap;
    let d = 0, t = 0;
    r.forEach((p, pi) => p.items.forEach((_, i) => { t++; if (progress[`road:${pi}:${i}`]) d++; }));
    return { done: d, total: t };
  }, [content, progress]);
  const next = useMemo(() => nextTopics(state, 3), [state]);
  const due = useMemo(() => review.filter((c) => c.due <= today()).length, [review]);

  return (
    <div>
      <PageHeader title="Study" sub="Every topic: lesson, animation, video, practice, recall." />
      <div className="md:grid md:grid-cols-2 md:gap-4">
        <Link href="/study/semester" className="block">
          <Card className="h-full">
            <p className="text-[13px] text-muted">Track 1</p>
            <h2 className="text-xl font-semibold">Semester</h2>
            <p className="mt-1 text-sm text-muted">{done} of {total} units done</p>
            <Bar value={done} max={total} className="mt-3" />
          </Card>
        </Link>
        <Link href="/study/career" className="mt-3 block md:mt-0">
          <Card className="h-full">
            <p className="text-[13px] text-muted">Track 2</p>
            <h2 className="text-xl font-semibold">Career growth</h2>
            <p className="mt-1 text-sm text-muted">{road.done} of {road.total} roadmap items done</p>
            <Bar value={road.done} max={road.total} className="mt-3" />
          </Card>
        </Link>
      </div>

      <Section title="Today's topics">
        {next.length === 0 ? <Card><p className="text-sm text-muted">Everything is done. Upload a new syllabus to continue.</p></Card> : (
          <ul className="flex flex-col gap-2">
            {next.map((n) => (
              <li key={n.id}>
                <Link href={`/study/lesson/${n.id}`} className="flex min-h-11 items-center justify-between gap-3 rounded-2xl border border-line bg-card p-4">
                  <span className="min-w-0"><span className="block text-[13px] text-muted">{n.sub}</span><span className="block font-medium">{n.title}</span></span>
                  <span className="text-[13px] text-accent">{lessons[decodeURIComponent(n.id)] ? "Open" : "Start"} ›</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="Tools">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {[
            { href: "/study/review", t: "Review", s: `${due} due` },
            { href: "/study/sources", t: "Sources", s: "Best per subject" },
            { href: "/study/upload", t: "Upload syllabus", s: "Maps lessons" },
            { href: "/ask", t: "Ask Claude", s: "Any doubt" },
          ].map((x) => (
            <Link key={x.href} href={x.href} className="flex min-h-11 flex-col justify-center rounded-2xl border border-line bg-card p-4">
              <span className="font-medium">{x.t}</span><span className="text-[13px] text-muted">{x.s}</span>
            </Link>
          ))}
        </div>
      </Section>
    </div>
  );
}
