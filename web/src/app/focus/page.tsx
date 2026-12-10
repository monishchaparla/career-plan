"use client";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { emptyLog, setState, today, useStore } from "@/lib/store";
import { buildDay, toMin } from "@/lib/logic";
import { useNowMin, type Block } from "../_lib/plan";

const MODES = { "50/10": [50, 10], "25/5": [25, 5] } as const;
type Mode = keyof typeof MODES;
const R = 120, C = 2 * Math.PI * R;
const mmss = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

export default function FocusPage() {
  const settings = useStore((s) => s.settings);
  const date = today();
  const nowMin = useNowMin();
  const [mode, setMode] = useState<Mode>("50/10");
  const [phase, setPhase] = useState<"focus" | "break">("focus");
  const total = MODES[mode][phase === "focus" ? 0 : 1] * 60;
  const [left, setLeft] = useState(total);
  const [running, setRunning] = useState(false);
  const [finished, setFinished] = useState<number | null>(null); // minutes just logged
  const endAt = useRef(0);
  const [goals, setGoals] = useState<{ t: string; ok: boolean }[]>([{ t: "", ok: false }, { t: "", ok: false }, { t: "", ok: false }]);
  const gKey = `focus-goals-${date}`;

  // one-off hydrate from localStorage on mount
  /* eslint-disable-next-line react-hooks/set-state-in-effect */
  useEffect(() => { try { const g = JSON.parse(localStorage.getItem(gKey) ?? "null"); if (Array.isArray(g) && g.length === 3) setGoals(g); } catch { /* ignore bad data */ } }, [gKey]);
  const editGoal = (i: number, patch: Partial<{ t: string; ok: boolean }>) => setGoals((gs) => { const n = gs.map((g, j) => (j === i ? { ...g, ...patch } : g)); localStorage.setItem(gKey, JSON.stringify(n)); return n; });

  const block = useMemo(() => {
    if (nowMin === null) return undefined;
    return (buildDay(settings, date) as Block[]).find((b) => toMin(b.start) <= nowMin && nowMin < toMin(b.end));
  }, [settings, date, nowMin]);

  const reset = useCallback((m: Mode, p: "focus" | "break") => { setRunning(false); setFinished(null); setPhase(p); setLeft(MODES[m][p === "focus" ? 0 : 1] * 60); }, []);

  const finish = useCallback(() => {
    setRunning(false);
    if (phase === "focus") {
      const mins = MODES[mode][0];
      setState((d) => { const l = (d.logs[date] ??= emptyLog()); l.focusMin = (l.focusMin ?? 0) + mins; });
      setFinished(mins); setPhase("break"); setLeft(MODES[mode][1] * 60);
    } else { setPhase("focus"); setLeft(MODES[mode][0] * 60); }
    if (typeof Notification !== "undefined" && Notification.permission === "granted") new Notification(phase === "focus" ? "Focus done. Take a break." : "Break over. Back to focus.");
  }, [phase, mode, date]);

  useEffect(() => {
    if (!running) return;
    const i = setInterval(() => {
      const s = Math.max(0, Math.round((endAt.current - Date.now()) / 1000));
      setLeft(s);
      if (s === 0) finish();
    }, 250);
    return () => clearInterval(i);
  }, [running, finish]);

  const start = () => {
    if (typeof Notification !== "undefined" && Notification.permission === "default") Notification.requestPermission();
    endAt.current = Date.now() + left * 1000; setFinished(null); setRunning(true);
  };
  const pause = () => setRunning(false);

  const frac = total > 0 ? left / total : 0;

  return (
    <div data-theme="dark" className="flex min-h-dvh flex-col bg-bg px-5 pb-8 pt-4 text-fg">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col">
        <div className="flex items-center justify-between">
          <Link href="/" className="inline-flex min-h-11 items-center text-sm text-muted">‹ Home</Link>
          <div className="flex gap-1" role="group" aria-label="Timer length">
            {(Object.keys(MODES) as Mode[]).map((m) => (
              <button key={m} type="button" aria-pressed={mode === m} disabled={running} onClick={() => { setMode(m); reset(m, "focus"); }}
                className={`min-h-11 rounded-full border px-4 text-sm disabled:opacity-50 ${mode === m ? "border-inv bg-inv text-inv-fg" : "border-line text-muted"}`}>{m}</button>
            ))}
          </div>
        </div>

        <p className="mt-4 text-center text-sm text-muted">{phase === "focus" ? "Studying" : "Break"}</p>
        <p className="text-center text-lg font-semibold">{phase === "focus" ? block?.title ?? "Free session" : "Stand, stretch, water."}</p>

        <div className="relative mx-auto mt-6 aspect-square w-full max-w-[300px]">
          <svg viewBox="0 0 280 280" className="h-full w-full -rotate-90" role="img" aria-label={`${mmss(left)} remaining`}>
            <circle cx="140" cy="140" r={R} fill="none" strokeWidth="10" className="stroke-soft" />
            <circle cx="140" cy="140" r={R} fill="none" strokeWidth="10" strokeLinecap="round" className={phase === "focus" ? "stroke-accent" : "stroke-ok"}
              strokeDasharray={C} strokeDashoffset={C * (1 - frac)} style={{ transition: "stroke-dashoffset 0.3s linear" }} />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center text-6xl font-bold tabular-nums" aria-live="off">{mmss(left)}</div>
        </div>

        <div className="mt-6 flex gap-2">
          <button type="button" onClick={running ? pause : start} className="min-h-12 flex-1 rounded-xl border border-inv bg-inv text-[15px] font-medium text-inv-fg">{running ? "Pause" : left < total ? "Resume" : "Start"}</button>
          <button type="button" onClick={() => reset(mode, phase)} className="min-h-12 rounded-xl border border-line px-5 text-[15px] font-medium">Reset</button>
        </div>

        {finished !== null && (
          <div className="mt-4 rounded-2xl border border-line bg-card p-4 text-center" role="status">
            <p className="font-medium">+{finished} min logged. Nice work.</p>
            <Link href="/study/review" className="mt-2 inline-flex min-h-11 items-center rounded-xl border border-line px-4 text-[15px] font-medium">Review now</Link>
          </div>
        )}

        <h2 className="mt-6 text-[13px] font-medium text-muted">Session goals</h2>
        <ul className="mt-2 space-y-2">
          {goals.map((g, i) => (
            <li key={i} className="flex items-center gap-3 rounded-xl border border-line bg-card px-3">
              <input type="checkbox" aria-label={`Goal ${i + 1} done`} checked={g.ok} onChange={(e) => editGoal(i, { ok: e.target.checked })} className="h-5 w-5 accent-[var(--accent)]" />
              <input value={g.t} onChange={(e) => editGoal(i, { t: e.target.value })} placeholder={`Goal ${i + 1}`} aria-label={`Goal ${i + 1}`}
                className={`min-h-11 min-w-0 flex-1 bg-transparent text-[15px] outline-none ${g.ok ? "text-muted line-through" : ""}`} />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
