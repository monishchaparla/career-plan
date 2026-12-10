"use client";
// Helpers shared by the /fitness pages (rings, week key, today's gym day, tabs). Only imported by files in src/app/fitness.
import Link from "next/link";
import { useMemo, useSyncExternalStore } from "react";
import { useStore, type AppState } from "@/lib/store";

export const FIT_LINKS = [
  { href: "/fitness", label: "Today" },
  { href: "/fitness/food", label: "Food" },
  { href: "/fitness/workout", label: "Workout" },
  { href: "/fitness/diet", label: "Diet" },
  { href: "/fitness/wellbeing", label: "Wellbeing" },
];

export function FitNav({ here }: { here: string }) {
  return (
    <nav aria-label="Fitness sections" className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1">
      {FIT_LINKS.map((l) => (
        <Link key={l.href} href={l.href} aria-current={l.href === here ? "page" : undefined}
          className={`inline-flex min-h-11 items-center rounded-full border px-4 text-[14px] whitespace-nowrap ${l.href === here ? "border-inv bg-inv text-inv-fg" : "border-line bg-card text-fg"}`}>{l.label}</Link>
      ))}
    </nav>
  );
}

// ISO date of this week's Monday (local time).
export function weekKey(d = new Date()): string {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return x.toLocaleDateString("en-CA");
}

export type Ex = { name: string; sets: number; reps: number; start: number };
export type Split = { day: string; ex: Ex[] };

export function useSplits(): Split[] {
  const gym = useStore((s) => s.content.gym);
  return useMemo(() => gym.map((g) => ({ day: g.day, ex: (g.ex as (string | number)[][]).map((e) => ({ name: String(e[0]), sets: Number(e[1]), reps: Number(e[2]), start: Number(e[3]) })) })), [gym]);
}

// Index into the split for a date: the log's own gymDay if set, else count of earlier logged gym days mod 3.
export function gymIndex(s: AppState, date: string): number {
  const own = s.logs[date]?.gymDay;
  if (own !== undefined) return own;
  return Object.entries(s.logs).filter(([d, l]) => d < date && l.gymDay !== undefined).length % 3;
}

export function Ring({ value, max, label, unit, size = 112 }: { value: number; max: number; label: string; unit: string; size?: number }) {
  const r = (size - 14) / 2, c = 2 * Math.PI * r;
  const frac = max > 0 ? Math.min(1, value / max) : 0;
  const over = max > 0 && value > max;
  return (
    <div className="flex flex-col items-center" role="img" aria-label={`${label}: ${Math.round(value)} of ${Math.round(max)} ${unit}`}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={9} className="stroke-soft" />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={9} strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - frac)}
          transform={`rotate(-90 ${size / 2} ${size / 2})`} className={over ? "stroke-warn" : "stroke-accent"} style={{ transition: "stroke-dashoffset .4s" }} />
        <text x="50%" y="48%" textAnchor="middle" dominantBaseline="middle" className="fill-fg text-[20px] font-semibold">{Math.round(value)}</text>
        <text x="50%" y="66%" textAnchor="middle" dominantBaseline="middle" className="fill-muted text-[12px]">/ {Math.round(max)} {unit}</text>
      </svg>
      <span className="mt-1 text-[13px] text-muted">{label}</span>
    </div>
  );
}

// Sleep times live in localStorage `sleep:<date>` as {bed, wake} JSON (not part of the shared store type).
export type Sleep = { bed: string; wake: string };
const sleepSubs = new Set<() => void>();
export function setSleep(date: string, v: Sleep) { localStorage.setItem(`sleep:${date}`, JSON.stringify(v)); sleepSubs.forEach((f) => f()); }
export function useSleep(date: string): Sleep | null {
  const raw = useSyncExternalStore(
    (f) => { sleepSubs.add(f); return () => { sleepSubs.delete(f); }; },
    () => localStorage.getItem(`sleep:${date}`),
    () => null,
  );
  return useMemo(() => { try { return raw ? (JSON.parse(raw) as Sleep) : null; } catch { return null; } }, [raw]);
}
export function sleepHours(s: Sleep): number {
  const [bh, bm] = s.bed.split(":").map(Number), [wh, wm] = s.wake.split(":").map(Number);
  let m = (wh * 60 + wm) - (bh * 60 + bm);
  if (m <= 0) m += 1440;
  return Math.round((m / 60) * 10) / 10;
}
