"use client";
import { useMemo, useState } from "react";
import { Card, PageHeader, Section, Button, Field, inputCls } from "@/components/ui";
import { setState, today, useStore, logFor } from "@/lib/store";
import { FitNav, setSleep, sleepHours, useSleep } from "../_shared";

const WATER_TARGET = 3000;

export default function Wellbeing() {
  const date = today();
  const skin = useStore((s) => s.content.skin);
  const log = useStore((s) => logFor(s, date));
  const weights = useStore((s) => s.weights);
  const sleep = useSleep(date);

  const missing = useMemo(() => skin.essentials.filter((e) => !skin.owned.some((o) => o.toLowerCase().includes(e.toLowerCase()))), [skin]);
  const toggle = (key: string) => setState((d) => { const l = (d.logs[date] ??= { done: {}, food: [], skin: {}, notes: "" }); l.skin[key] = !l.skin[key]; });
  const addWater = (ml: number) => setState((d) => { const l = (d.logs[date] ??= { done: {}, food: [], skin: {}, notes: "" }); l.water = Math.max(0, (l.water ?? 0) + ml); });
  const water = log.water ?? 0;

  const list = (k: "am" | "pm" | "body", title: string) => (
    <Card>
      <h3 className="mb-1 font-medium">{title}</h3>
      <ul>
        {skin[k].map((step, i) => (
          <li key={i}><label className="flex min-h-11 items-center gap-3 py-1">
            <input type="checkbox" className="size-5 accent-[var(--accent)]" checked={!!log.skin[`${k}:${i}`]} onChange={() => toggle(`${k}:${i}`)} />
            <span className={log.skin[`${k}:${i}`] ? "text-muted line-through" : ""}>{step}</span>
          </label></li>
        ))}
      </ul>
    </Card>
  );

  return (
    <div>
      <PageHeader title="Wellbeing" back={{ href: "/fitness", label: "Fitness" }} />
      <FitNav here="/fitness/wellbeing" />
      {missing.length > 0 && (
        <div role="alert" className="mb-4 rounded-2xl bg-warn-soft p-3 text-sm text-warn">
          Missing essentials: <strong>{missing.join(", ")}</strong>. Sunscreen matters most with tretinoin.
        </div>
      )}
      <div className="md:grid md:grid-cols-2 md:gap-4">
        <div className="space-y-3">
          <h2 className="text-[13px] font-medium text-muted">Skin</h2>
          {list("am", "Morning")}
          {list("pm", "Night")}
          {list("body", "Body")}
          <p className="text-[13px] text-muted">{skin.notes}</p>
        </div>
        <div>
          <Section title="Sleep">
            <SleepCard date={date} sleep={sleep} />
          </Section>
          <Section title="Water">
            <Card>
              <div className="flex items-center justify-between"><span className="font-medium">{(water / 1000).toFixed(2)} L <span className="text-muted">/ {WATER_TARGET / 1000} L</span></span>
                <div className="flex gap-2"><Button onClick={() => addWater(250)}>+250</Button><Button onClick={() => addWater(500)}>+500</Button></div></div>
            </Card>
          </Section>
          <Section title="Weight">
            <WeightCard date={date} weights={weights} />
          </Section>
        </div>
      </div>
    </div>
  );
}

function SleepCard({ date, sleep }: { date: string; sleep: { bed: string; wake: string } | null }) {
  const bed = sleep?.bed ?? "22:00", wake = sleep?.wake ?? "06:00";
  return (
    <Card>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Bedtime"><input type="time" className={inputCls} value={bed} onChange={(e) => e.target.value && setSleep(date, { bed: e.target.value, wake })} /></Field>
        <Field label="Woke up"><input type="time" className={inputCls} value={wake} onChange={(e) => e.target.value && setSleep(date, { bed, wake: e.target.value })} /></Field>
      </div>
      <p className="mt-2 text-sm text-muted">{sleep ? `${sleepHours(sleep)} h slept. Aim for 8 h (10 pm to 6 am).` : "Not logged today. Pick times to save."}</p>
    </Card>
  );
}

function WeightCard({ date, weights }: { date: string; weights: { date: string; kg: number }[] }) {
  const [v, setV] = useState("");
  const n = Number(v);
  const err = v && !(n >= 25 && n <= 250) ? "Weight must be between 25 and 250 kg." : "";
  const sorted = useMemo(() => [...weights].sort((a, b) => a.date.localeCompare(b.date)).slice(-14), [weights]);

  const save = () => {
    if (!(n >= 25 && n <= 250)) return;
    setState((d) => {
      const i = d.weights.findIndex((w) => w.date === date);
      if (i >= 0) d.weights[i].kg = n; else d.weights.push({ date, kg: n });
      const latest = [...d.weights].sort((a, b) => a.date.localeCompare(b.date)).at(-1)!;
      d.settings.profile.weightKg = latest.kg;
    });
    setV("");
  };

  const W = 300, H = 90, P = 8;
  const kgs = sorted.map((w) => w.kg);
  const lo = Math.min(...kgs) - 0.5, hi = Math.max(...kgs) + 0.5;
  const pts = sorted.map((w, i) => `${P + (sorted.length > 1 ? (i / (sorted.length - 1)) * (W - 2 * P) : (W - 2 * P) / 2)},${H - P - ((w.kg - lo) / (hi - lo)) * (H - 2 * P)}`);

  return (
    <Card>
      <form className="flex items-end gap-2" onSubmit={(e) => { e.preventDefault(); save(); }}>
        <Field label="Today's weight (kg)"><input className={inputCls + " w-full"} inputMode="decimal" value={v} onChange={(e) => setV(e.target.value)} /></Field>
        <Button type="submit" variant="primary" disabled={!v || !!err}>Save</Button>
      </form>
      {err && <p role="alert" className="mt-2 text-sm text-bad">{err}</p>}
      {sorted.length > 1 ? (
        <svg viewBox={`0 0 ${W} ${H}`} className="mt-3 w-full" role="img" aria-label={`Weight trend, ${sorted[0].kg} to ${sorted.at(-1)!.kg} kg`}>
          <polyline points={pts.join(" ")} fill="none" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" className="stroke-accent" />
          {pts.map((p, i) => <circle key={i} cx={p.split(",")[0]} cy={p.split(",")[1]} r={3} className="fill-accent" />)}
        </svg>
      ) : <p className="mt-3 text-sm text-muted">Log at least two weigh-ins to see a trend.</p>}
      {sorted.length > 0 && <p className="mt-1 text-sm text-muted">Latest {sorted.at(-1)!.kg} kg ({sorted.at(-1)!.date})</p>}
    </Card>
  );
}
