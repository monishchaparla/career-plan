// Shared helpers for Home / Today / Settings (builder A). Not a route (underscore folder).
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { toMin } from "@/lib/logic";

export type Block = { id: string; start: string; end: string; kind: string; title: string; detail: string };

export const ALARM_KINDS = ["class", "gym", "study", "meal", "review", "buffer", "free"] as const;
export const DEFAULT_RANKS: Record<string, number> = { class: 3, gym: 3, study: 2, meal: 2, review: 2, buffer: 1, free: 1 };
const RANK_KEY = "alarm-ranks";

export function loadRanks(): Record<string, number> {
  try { return { ...DEFAULT_RANKS, ...JSON.parse(localStorage.getItem(RANK_KEY) ?? "{}") }; } catch { return DEFAULT_RANKS; }
}
const rankSubs = new Set<() => void>();
export const saveRanks = (r: Record<string, number>) => { localStorage.setItem(RANK_KEY, JSON.stringify(r)); rankSubs.forEach((f) => f()); };
const rankSub = (f: () => void) => { rankSubs.add(f); return () => { rankSubs.delete(f); }; };
// Alarm ranks from localStorage; defaults on the server / first render.
export function useRanks(): Record<string, number> {
  const raw = useSyncExternalStore(rankSub, () => localStorage.getItem(RANK_KEY) ?? "", () => "");
  return useMemo(() => { try { return { ...DEFAULT_RANKS, ...JSON.parse(raw || "{}") }; } catch { return DEFAULT_RANKS; } }, [raw]);
}

// Exam study blocks always alarm.
export const rankOf = (b: Block, r: Record<string, number>) => (b.kind === "study" && b.title.startsWith("Exam:") ? 3 : r[b.kind] ?? 1);
export const RANK_LABEL: Record<number, { label: string; tone?: "fit" | "accent" }> = { 3: { label: "Alarm", tone: "fit" }, 2: { label: "Notify", tone: "accent" }, 1: { label: "Silent" } };

// Buffers and free time are not tracked as "done".
export const trackable = (bs: Block[]) => bs.filter((b) => b.kind !== "buffer" && b.kind !== "free");

export const openHref = (b: Block) => (b.kind === "gym" ? "/fitness/workout" : b.kind === "meal" ? "/fitness/food" : b.kind === "class" ? "/study/semester" : "/study");

export const range = (b: Block) => `${b.start}-${b.end}`;
export const minsOf = (b: Block) => toMin(b.end) - toMin(b.start);

// Current minutes-of-day, null until mounted (avoids SSR mismatch).
export function useNowMin(): number | null {
  const [n, setN] = useState<number | null>(null);
  useEffect(() => {
    const t = () => { const d = new Date(); setN(d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60); };
    t();
    const i = setInterval(t, 15000);
    return () => clearInterval(i);
  }, []);
  return n;
}

export const shiftDate = (date: string, days: number) => { const d = new Date(date + "T00:00:00"); d.setDate(d.getDate() + days); return d.toLocaleDateString("en-CA"); };
