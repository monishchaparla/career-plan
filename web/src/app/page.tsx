"use client";
import Link from "next/link";
import { useMemo } from "react";
import { Bar, Button, Card, Chip, LinkButton, Section } from "@/components/ui";
import { Icon, ThemeToggle } from "@/components/AppShell";
import { emptyLog, logFor, setState, today, useStore } from "@/lib/store";
import { buildDay, targets, toMin } from "@/lib/logic";
import { useRanks, minsOf, openHref, range, rankOf, RANK_LABEL, shiftDate, trackable, useNowMin, type Block } from "./_lib/plan";

const day = (s: string) => new Date(s + "T00:00:00").toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "short" });

export default function Home() {
  const settings = useStore((s) => s.settings);
  const logs = useStore((s) => s.logs);
  const date = today();
  const log = useStore((s) => logFor(s, date));
  const review = useStore((s) => s.review);
  const jobs = useStore((s) => s.jobs);
  const now = useNowMin();
  const ranks = useRanks();

  const blocks = useMemo(() => buildDay(settings, date) as Block[], [settings, date]);
  const track = useMemo(() => trackable(blocks), [blocks]);
  const done = track.filter((b) => log.done[b.id]).length;
  const cur = now === null ? undefined : blocks.find((b) => toMin(b.start) <= now && now < toMin(b.end));
  const upcoming = now === null ? [] : blocks.filter((b) => toMin(b.start) > now && b.kind !== "buffer").slice(0, 3);
  const dueCards = useMemo(() => review.filter((c) => c.due <= date).length, [review, date]);
  const t = targets(settings.profile);
  const eaten = log.food.reduce((a, f) => a + f.protein, 0);
  const queued = useMemo(() => jobs.filter((j) => !["applied", "interview", "offer", "rejected"].includes(j.status)).length, [jobs]);
  const studyDone = track.filter((b) => b.kind === "study" && log.done[b.id]).length;
  const studyAll = track.filter((b) => b.kind === "study").length;

  // streak: consecutive days with >=60% blocks done; today only counts once it qualifies.
  const streak = useMemo(() => {
    const ok = (d: string) => { const tb = trackable(buildDay(settings, d) as Block[]); const l = logs[d]; return !!l && tb.length > 0 && tb.filter((b) => l.done[b.id]).length / tb.length >= 0.6; };
    let n = 0; let d = ok(date) ? date : shiftDate(date, -1);
    while (n < 365 && ok(d)) { n++; d = shiftDate(d, -1); }
    return n;
  }, [settings, logs, date]);

  const mutate = (fn: (l: ReturnType<typeof emptyLog>) => void) => setState((d) => { const l = (d.logs[date] ??= emptyLog()); fn(l); });
  const pct = cur && now !== null ? Math.round(((now - toMin(cur.start)) / minsOf(cur)) * 100) : 0;

  return (
    <div className="pb-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm text-muted">
          <span>{day(date)}</span>
          <span className="flex items-center gap-1.5 rounded-full bg-ok-soft px-2.5 py-1 text-xs text-ok"><span className="h-1.5 w-1.5 rounded-full bg-ok" />Saved on this device</span>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/study" aria-label="Search" className="flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-card text-fg"><Icon size={18} d="M11 19a8 8 0 1 1 0-16 8 8 0 0 1 0 16zM21 21l-4.3-4.3" /></Link>
          <ThemeToggle />
        </div>
      </div>

      <h1 className="mt-4 text-2xl font-bold tracking-tight">{done} of {track.length} blocks done</h1>
      <Bar className="mt-2" value={done} max={track.length} />

      <div className="mt-4 md:grid md:grid-cols-2 md:gap-4">
        <section aria-label="Now" className="rounded-[20px] bg-inv p-5 text-inv-fg">
          {now === null ? <p className="text-sm opacity-70">Loading your day...</p> : cur ? (
            <>
              <p className="text-xs font-medium uppercase tracking-wide opacity-70">Now</p>
              <h2 className="mt-1 text-xl font-semibold">{cur.title}</h2>
              <p className="text-sm opacity-70">{range(cur)} · {Math.max(0, Math.ceil(toMin(cur.end) - now))} min left</p>
              {cur.detail && <p className="mt-2 text-sm opacity-80">{cur.detail}</p>}
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-inv-fg/20" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}><div className="h-full rounded-full bg-inv-fg" style={{ width: `${pct}%` }} /></div>
              <div className="mt-4 flex gap-2">
                <Link href={openHref(cur)} className="inline-flex min-h-11 flex-1 items-center justify-center rounded-xl bg-inv-fg px-4 text-[15px] font-medium text-inv">Open</Link>
                <Link href="/focus" className="inline-flex min-h-11 flex-1 items-center justify-center rounded-xl border border-inv-fg/30 px-4 text-[15px] font-medium">Focus 50 min</Link>
              </div>
            </>
          ) : (
            <>
              <p className="text-xs font-medium uppercase tracking-wide opacity-70">Now</p>
              <h2 className="mt-1 text-xl font-semibold">Nothing scheduled</h2>
              <p className="text-sm opacity-70">Outside your day window.</p>
              <Link href="/focus" className="mt-4 inline-flex min-h-11 items-center justify-center rounded-xl border border-inv-fg/30 px-4 text-[15px] font-medium">Focus 50 min</Link>
            </>
          )}
        </section>

        <div className="mt-4 grid grid-cols-2 gap-2 md:mt-0 md:content-start">
          <Button onClick={() => mutate((l) => l.food.push({ name: "Quick protein", kcal: 80, protein: 20 }))} className="text-left">+20 g protein<span className="block text-xs font-normal text-muted">{eaten} / {t.protein} g today</span></Button>
          <Button onClick={() => mutate((l) => { l.water = (l.water ?? 0) + 250; })} className="text-left">+250 ml water<span className="block text-xs font-normal text-muted">{log.water ?? 0} ml today</span></Button>
          <LinkButton href="/study/review" className="!justify-start">Review · {dueCards} due</LinkButton>
          <LinkButton href="/ask" className="!justify-start">Ask Claude</LinkButton>
        </div>
      </div>

      <Section title="Your spaces">
        <div className="grid grid-cols-3 gap-2">
          <Link href="/fitness"><Card className="h-full"><p className="text-xs text-fit">Fitness</p><p className="mt-1 text-lg font-semibold">{eaten}<span className="text-xs font-normal text-muted"> / {t.protein} g</span></p><p className="text-xs text-muted">protein</p></Card></Link>
          <Link href="/study"><Card className="h-full"><p className="text-xs text-accent">Study</p><p className="mt-1 text-lg font-semibold">{studyDone}<span className="text-xs font-normal text-muted"> / {studyAll}</span></p><p className="text-xs text-muted">study blocks</p></Card></Link>
          <Link href="/career"><Card className="h-full"><p className="text-xs text-ok">Career</p><p className="mt-1 text-lg font-semibold">{queued}</p><p className="text-xs text-muted">jobs queued</p></Card></Link>
        </div>
      </Section>

      <div className="md:grid md:grid-cols-2 md:gap-4">
        <Section title="Up next">
          {upcoming.length === 0 ? <Card className="text-sm text-muted">Nothing left today.</Card> : (
            <Card className="divide-y divide-line !p-0">
              {upcoming.map((b) => { const r = RANK_LABEL[rankOf(b, ranks)]; return (
                <div key={b.id} className="flex items-center justify-between gap-3 px-4 py-3">
                  <div className="min-w-0"><p className="truncate text-[15px] font-medium">{b.title}</p><p className="text-xs text-muted">{range(b)}</p></div>
                  <Chip tone={r.tone}>{r.label}</Chip>
                </div>
              ); })}
            </Card>
          )}
        </Section>

        <Section title="Productivity">
          <div className="grid grid-cols-2 gap-2">
            <Card><p className="text-xs text-muted">Focus today</p><p className="mt-1 text-2xl font-bold">{log.focusMin ?? 0}<span className="text-sm font-normal text-muted"> min</span></p></Card>
            <Card><p className="text-xs text-muted">Streak (60%+ days)</p><p className="mt-1 text-2xl font-bold">{streak}<span className="text-sm font-normal text-muted"> {streak === 1 ? "day" : "days"}</span></p></Card>
          </div>
        </Section>
      </div>
    </div>
  );
}
