"use client";
import { useEffect, useMemo, useState } from "react";
import { Card, PageHeader, Button, Chip, YouTube, inputCls } from "@/components/ui";
import { setState, today, useStore } from "@/lib/store";
import { nextLoad } from "@/lib/logic";
import { postJson } from "@/lib/api";
import { FitNav, gymIndex, useSplits, type Ex } from "../_shared";

const FORM: Record<string, { cues: string[]; mistakes: string[] }> = {
  "Bench press": { cues: ["Shoulder blades pinched and down", "Feet planted, slight arch", "Bar to mid-chest, press up and back"], mistakes: ["Bouncing the bar off the chest", "Flaring elbows to 90 degrees"] },
  "Overhead press": { cues: ["Squeeze glutes and abs", "Bar path straight over mid-foot", "Head through at the top"], mistakes: ["Leaning back hard", "Pressing in front of the face"] },
  "Incline DB press": { cues: ["Bench at 30 degrees", "Elbows about 45 degrees from torso", "Lower to a deep chest stretch"], mistakes: ["Bench too steep (shoulders take over)", "Dumbbells drifting wide"] },
  "Lateral raise": { cues: ["Slight forward lean, soft elbows", "Lead with elbows, not hands", "Stop at shoulder height"], mistakes: ["Swinging with the back", "Shrugging the traps"] },
  "Triceps pushdown": { cues: ["Elbows pinned to ribs", "Full lockout at the bottom", "Control the way up"], mistakes: ["Elbows drifting forward", "Leaning over the weight"] },
  "Lat pulldown": { cues: ["Chest up, slight lean back", "Pull elbows down to ribs", "Bar to upper chest"], mistakes: ["Pulling behind the neck", "Yanking with momentum"] },
  "Seated cable row": { cues: ["Sit tall, neutral spine", "Pull handle to lower ribs", "Squeeze shoulder blades together"], mistakes: ["Rocking the torso", "Shrugging shoulders up"] },
  "DB row": { cues: ["Flat back, hand on bench", "Pull elbow toward hip", "Pause at the top"], mistakes: ["Twisting the torso", "Using a jerk to lift"] },
  "Face pull": { cues: ["Rope at face height", "Pull to forehead, elbows high", "Rotate hands outward at the end"], mistakes: ["Going too heavy", "Pulling to the chest"] },
  "DB curl": { cues: ["Elbows fixed at sides", "Full range, supinate at the top", "Lower slowly (2-3 s)"], mistakes: ["Swinging the body", "Half reps at the top"] },
  Squat: { cues: ["Brace core, chest up", "Knees track over toes", "Hip crease below knee"], mistakes: ["Knees caving in", "Heels lifting or back rounding"] },
  "Romanian deadlift": { cues: ["Soft knees, push hips back", "Bar slides along the thighs", "Stop when hamstrings stretch"], mistakes: ["Rounding the lower back", "Squatting it instead of hinging"] },
  "Leg press": { cues: ["Feet shoulder width, mid-platform", "Lower until knees about 90 degrees", "Press through the whole foot"], mistakes: ["Lower back peeling off the seat", "Locking knees hard"] },
  "Leg curl": { cues: ["Hips pressed into pad", "Curl smoothly to full squeeze", "Slow lowering"], mistakes: ["Lifting hips", "Using momentum"] },
  "Calf raise": { cues: ["Full stretch at the bottom", "Rise onto the big toe", "Pause 1 s at the top"], mistakes: ["Bouncing reps", "Short range of motion"] },
  "Neck flexion/extension (light)": { cues: ["Very light load or hand resistance", "Slow 3 s each way", "Stop at any pinch or dizziness"], mistakes: ["Going heavy", "Jerking the neck"] },
};
const GENERIC = { cues: ["Warm up with a lighter set", "Control the lowering phase", "Full range of motion"], mistakes: ["Ego lifting", "Rushing reps"] };
const COMPOUND = new Set(["Bench press", "Overhead press", "Squat", "Romanian deadlift", "Leg press", "Lat pulldown", "Seated cable row", "Incline DB press"]);

export default function WorkoutPage() {
  const date = today();
  const splits = useSplits();
  const idx = useStore((s) => gymIndex(s, date));
  const split = splits[idx % splits.length];
  const [timer, setTimer] = useState(0);

  useEffect(() => {
    if (timer <= 0) return;
    const id = setInterval(() => setTimer((t) => Math.max(0, t - 1)), 1000);
    return () => clearInterval(id);
  }, [timer > 0]); // eslint-disable-line react-hooks/exhaustive-deps

  const setDay = (i: number) => setState((d) => { const l = (d.logs[date] ??= { done: {}, food: [], skin: {}, notes: "" }); l.gymDay = i; });

  return (
    <div className={timer > 0 ? "pb-28" : ""}>
      <PageHeader title={`${split.day} day`} sub="Mon-Sat, commercial gym" back={{ href: "/fitness", label: "Fitness" }} />
      <FitNav here="/fitness/workout" />
      <div className="mb-4 flex gap-2" aria-label="Change day">
        {splits.map((s, i) => <Chip key={s.day} on={i === idx % splits.length} onClick={() => setDay(i)}>{s.day}</Chip>)}
      </div>
      <div className="space-y-4 md:grid md:grid-cols-2 md:gap-4 md:space-y-0">
        {split.ex.map((e) => <ExCard key={e.name} ex={e} dayIdx={idx % splits.length} onDone={() => setTimer(90)} />)}
      </div>
      <button type="button" onClick={() => setTimer(90)} className="mt-4 min-h-11 text-sm text-accent">Start 90 s rest timer</button>
      {timer > 0 && (
        <div className="fixed inset-x-0 bottom-16 z-20 mx-auto flex max-w-md items-center justify-between gap-2 rounded-2xl border border-line bg-card p-3 shadow-lg md:bottom-4" role="timer" aria-live="off">
          <span className="text-2xl font-semibold tabular-nums">{Math.floor(timer / 60)}:{String(timer % 60).padStart(2, "0")}</span>
          <div className="flex gap-2">
            <Button onClick={() => setTimer((t) => Math.max(0, t - 15))}>-15</Button>
            <Button onClick={() => setTimer((t) => t + 15)}>+15</Button>
            <Button variant="primary" onClick={() => setTimer(0)}>Skip</Button>
          </div>
        </div>
      )}
    </div>
  );
}

function ExCard({ ex, dayIdx, onDone }: { ex: Ex; dayIdx: number; onDone: () => void }) {
  const date = today();
  const hist = useStore((s) => s.lifts[ex.name]);
  const video = useStore((s) => s.videos[`ex:${ex.name}`]);
  const step = COMPOUND.has(ex.name) ? 2.5 : 1.25;
  const history = useMemo(() => (hist ?? []).filter((h) => h.date < date), [hist, date]);
  const suggested = nextLoad(history, ex.start, step) as number;
  const todays = hist?.find((h) => h.date === date);
  const [kg, setKg] = useState(String(suggested));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const f = FORM[ex.name] ?? GENERIC;
  const q = `${ex.name} proper form technique`;

  async function find() {
    setBusy(true); setErr("");
    try {
      const v = await postJson<{ youtubeId: string; title?: string; channel?: string }>("/api/video", { query: q, kind: "exercise" });
      setState((d) => { d.videos[`ex:${ex.name}`] = { youtubeId: v.youtubeId, title: v.title, channel: v.channel }; });
    } catch (e) { setErr(e instanceof Error ? e.message : "No video found."); }
    finally { setBusy(false); }
  }
  function record(hit: boolean) {
    const n = Number(kg);
    if (!(n >= 0 && n <= 500)) return;
    setState((d) => {
      const arr = (d.lifts[ex.name] ??= []);
      const i = arr.findIndex((h) => h.date === date);
      if (i >= 0) arr[i] = { date, kg: n, hit }; else arr.push({ date, kg: n, hit });
      const l = (d.logs[date] ??= { done: {}, food: [], skin: {}, notes: "" });
      l.gymDay = dayIdx;
    });
    onDone();
  }

  return (
    <Card className={todays ? (todays.hit ? "border-ok" : "border-warn") : ""}>
      <h2 className="text-lg font-semibold">{ex.name}</h2>
      <p className="text-sm text-muted">{ex.sets} x {ex.reps} @ {suggested} kg suggested</p>
      <div className="mt-3">
        {video ? <YouTube id={video.youtubeId} title={video.title || `${ex.name} form`} /> : (
          <div className="rounded-xl bg-soft p-3">
            <Button onClick={find} disabled={busy} className="w-full">{busy ? "Searching..." : "Find form video"}</Button>
            {err && <p role="alert" className="mt-2 text-sm text-bad">{err}</p>}
            <a href={`https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex min-h-11 items-center text-sm text-accent">Search on YouTube</a>
          </div>
        )}
      </div>
      <ul className="mt-3 list-disc space-y-1 pl-5 text-sm">{f.cues.map((c) => <li key={c}>{c}</li>)}</ul>
      <p className="mt-2 text-[13px] font-medium text-bad">Common mistakes</p>
      <ul className="list-disc space-y-1 pl-5 text-sm text-muted">{f.mistakes.map((c) => <li key={c}>{c}</li>)}</ul>
      <div className="mt-4 flex items-end gap-2">
        <label className="flex w-24 flex-col gap-1 text-[13px] text-muted">kg
          <input className={inputCls} inputMode="decimal" value={kg} onChange={(e) => setKg(e.target.value)} />
        </label>
        <Button variant="primary" className="flex-1" onClick={() => record(true)}>All reps</Button>
        <Button className="flex-1" onClick={() => record(false)}>Missed</Button>
      </div>
      {todays && <p className="mt-2 text-sm text-muted" role="status">Logged today: {todays.kg} kg, {todays.hit ? "all reps" : "missed"}</p>}
    </Card>
  );
}
