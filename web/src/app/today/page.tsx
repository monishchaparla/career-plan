"use client";
import { useMemo, useState } from "react";
import { Bar, Button, Card, Chip, PageHeader } from "@/components/ui";
import { emptyLog, logFor, setState, today, useStore } from "@/lib/store";
import { buildDay, examMode, toMin, weekday } from "@/lib/logic";
import { useRanks, range, rankOf, RANK_LABEL, shiftDate, trackable, useNowMin, type Block } from "../_lib/plan";

export default function TodayPage() {
  const settings = useStore((s) => s.settings);
  const [date, setDate] = useState(today());
  const log = useStore((s) => logFor(s, date));
  const prevLog = useStore((s) => logFor(s, shiftDate(date, -1)));
  const now = useNowMin();
  const ranks = useRanks();

  const isToday = date === today();
  const blocks = useMemo(() => buildDay(settings, date) as Block[], [settings, date]);
  const track = useMemo(() => trackable(blocks), [blocks]);
  const done = track.filter((b) => log.done[b.id]).length;
  const carried = useMemo(() => trackable(buildDay(settings, shiftDate(date, -1)) as Block[]).filter((b) => b.kind === "study" && !prevLog.done[b.id]), [settings, date, prevLog]);
  const ex = useMemo(() => examMode(date, settings.exams, settings.examLead), [settings, date]);
  const nowMin = isToday ? now : null;

  const toggle = (id: string) => setState((d) => { const l = (d.logs[date] ??= emptyLog()); l.done[id] = !l.done[id]; });

  return (
    <div>
      <PageHeader title="Today" sub={`${weekday(date)}, ${date} · ${done} of ${track.length} done`}
        right={<div className="flex gap-1">
          <Button aria-label="Previous day" onClick={() => setDate(shiftDate(date, -1))} className="!px-3">‹</Button>
          <Button aria-label="Back to today" disabled={isToday} onClick={() => setDate(today())} className="!px-3">Today</Button>
          <Button aria-label="Next day" onClick={() => setDate(shiftDate(date, 1))} className="!px-3">›</Button>
        </div>} />
      <Bar value={done} max={track.length} className="mb-4" />

      <div className="space-y-2">
        {ex.on && ex.exam && <Card className="!border-transparent bg-bad-soft text-bad"><p className="font-medium">Exam mode: {ex.exam.subj} in {ex.daysLeft} {ex.daysLeft === 1 ? "day" : "days"}</p><p className="text-sm">Study blocks are now exam revision plus light DSA.</p></Card>}
        {isToday && carried.length > 0 && (
          <Card className="!border-transparent bg-warn-soft text-warn">
            <p className="font-medium">{carried.length} study {carried.length === 1 ? "block" : "blocks"} carried over from yesterday</p>
            <p className="text-sm">{carried.map((b) => `${b.title} (${b.start})`).join(", ")}</p>
          </Card>
        )}
      </div>

      <ol className="mt-4 space-y-2">
        {blocks.map((b) => {
          const isNow = nowMin !== null && toMin(b.start) <= nowMin && nowMin < toMin(b.end);
          const can = b.kind !== "buffer" && b.kind !== "free";
          const r = RANK_LABEL[rankOf(b, ranks)];
          const ticked = !!log.done[b.id];
          return (
            <li key={b.id}>
              <label className={`flex min-h-14 items-start gap-3 rounded-2xl border p-3 ${isNow ? "border-accent bg-accent-soft" : "border-line bg-card"} ${can ? "" : "opacity-70"}`}>
                {can ? <input type="checkbox" checked={ticked} onChange={() => toggle(b.id)} className="mt-0.5 h-6 w-6 shrink-0 accent-[var(--accent)]" /> : <span className="h-6 w-6 shrink-0" />}
                <span className="min-w-0 flex-1">
                  <span className={`block text-[15px] font-medium ${ticked ? "text-muted line-through" : ""}`}>{b.title}</span>
                  <span className="block text-xs text-muted">{range(b)}{b.detail ? ` · ${b.detail}` : ""}</span>
                </span>
                {isNow ? <Chip tone="accent">Now</Chip> : can && <Chip tone={r.tone}>{r.label}</Chip>}
              </label>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
