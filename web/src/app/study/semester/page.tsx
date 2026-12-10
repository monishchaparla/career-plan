"use client";
import Link from "next/link";
import { useMemo } from "react";
import { Bar, Card, Chip, PageHeader } from "@/components/ui";
import { today, useStore } from "@/lib/store";
import { subjectsOf, unitDone, type Exam } from "../lib";

const daysTo = (d: string) => Math.ceil((new Date(`${d}T00:00:00`).getTime() - new Date(`${today()}T00:00:00`).getTime()) / 864e5);

export default function Semester() {
  const content = useStore((s) => s.content);
  const progress = useStore((s) => s.progress);
  const settings = useStore((s) => s.settings);
  const subjects = useMemo(() => content.subjects as unknown as ReturnType<typeof subjectsOf>, [content]);
  const exams = useMemo(() => ((settings as unknown as { exams?: Exam[] }).exams ?? []).filter((e) => e.date), [settings]);

  return (
    <div>
      <PageHeader title="Semester" sub="3-2: units done per subject" back={{ href: "/study", label: "Study" }} />
      {exams.length === 0 && (
        <Link href="/study/upload" className="mb-4 block rounded-2xl border border-line bg-warn-soft p-4 text-warn">
          <span className="font-medium">No exam dates yet.</span> <span className="text-sm">Upload the exam calendar to see countdowns ›</span>
        </Link>
      )}
      <div className="grid gap-3 md:grid-cols-2">
        {subjects.map((sub) => {
          const done = sub.units.filter((u, i) => unitDone(progress, sub.code, i, u)).length;
          const ex = exams.find((e) => e.subj === sub.name || e.subj === sub.code);
          const left = ex ? daysTo(ex.date) : null;
          return (
            <Link key={sub.code} href={`/study/subject/${sub.code}`} className="block">
              <Card className="h-full">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0"><p className="text-[13px] text-muted">{sub.code}</p><h2 className="text-lg font-semibold">{sub.name}</h2></div>
                  {left !== null && <Chip tone={left <= 14 ? "bad" : "accent"}>{left < 0 ? "Exam over" : left === 0 ? "Exam today" : `${left} days`}</Chip>}
                </div>
                <p className="mt-1 line-clamp-2 text-[13px] text-muted">{sub.book}</p>
                <p className="mt-2 text-sm">{done} of {sub.units.length} units</p>
                <Bar value={done} max={sub.units.length} className="mt-2" />
              </Card>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
