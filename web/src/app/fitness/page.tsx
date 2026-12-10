"use client";
import { useMemo } from "react";
import Link from "next/link";
import { Card, PageHeader, Section, Button, LinkButton, Chip, Bar } from "@/components/ui";
import { setState, today, useStore, logFor } from "@/lib/store";
import { targets, adjustKcal } from "@/lib/logic";
import { FitNav, Ring, gymIndex, useSplits, useSleep, sleepHours } from "./_shared";

const WATER_TARGET = 3000;

export default function FitnessToday() {
  const date = today();
  const settings = useStore((s) => s.settings);
  const log = useStore((s) => logFor(s, date));
  const weights = useStore((s) => s.weights);
  const lifts = useStore((s) => s.lifts);
  const skin = useStore((s) => s.content.skin);
  const idx = useStore((s) => gymIndex(s, date));
  const splits = useSplits();
  const sleep = useSleep(date);

  const t = useMemo(() => targets(settings.profile), [settings.profile]);
  const eaten = useMemo(() => log.food.reduce((a, f) => ({ kcal: a.kcal + f.kcal, protein: a.protein + f.protein }), { kcal: 0, protein: 0 }), [log.food]);
  const split = splits[idx % splits.length];
  const doneEx = split.ex.filter((e) => lifts[e.name]?.some((l) => l.date === date)).length;
  const water = log.water ?? 0;
  const adj = useMemo(() => adjustKcal(weights, settings.profile.goal), [weights, settings.profile.goal]);
  const sortedW = useMemo(() => [...weights].sort((a, b) => a.date.localeCompare(b.date)).slice(-7), [weights]);
  const trend = sortedW.length > 1 ? Math.round((sortedW.at(-1)!.kg - sortedW[0].kg) * 10) / 10 : null;
  const skinDone = (k: "am" | "pm") => skin[k].length > 0 && skin[k].every((_, i) => log.skin[`${k}:${i}`]);

  const addWater = (ml: number) => setState((d) => { const l = (d.logs[date] ??= { done: {}, food: [], skin: {}, notes: "" }); l.water = Math.max(0, (l.water ?? 0) + ml); });
  const applyAdj = () => setState((d) => { d.settings.profile.kcalAdjust = (d.settings.profile.kcalAdjust || 0) + adj; });

  return (
    <div>
      <PageHeader title="Fitness" sub={`${settings.profile.goal === "bulk" ? "Lean bulk" : settings.profile.goal} · ${t.kcal} kcal · ${t.protein} g protein`} />
      <FitNav here="/fitness" />
      <div className="md:grid md:grid-cols-2 md:gap-4">
        <div>
          <Card>
            <div className="flex justify-around">
              <Ring value={eaten.protein} max={t.protein} label="Protein" unit="g" />
              <Ring value={eaten.kcal} max={t.kcal} label="Calories" unit="kcal" />
            </div>
            <p className="mt-3 text-center text-sm text-muted">
              {eaten.protein >= t.protein ? "Protein target hit." : `${t.protein - eaten.protein} g protein to go`} · {Math.max(0, t.kcal - eaten.kcal)} kcal left
            </p>
            <LinkButton href="/fitness/food" variant="primary" className="mt-3 w-full">+ Log food</LinkButton>
          </Card>

          <Section title="Water">
            <Card>
              <div className="flex items-center justify-between"><span className="text-[15px] font-medium">{(water / 1000).toFixed(2)} L <span className="text-muted">/ {WATER_TARGET / 1000} L</span></span>
                <div className="flex gap-2"><Button onClick={() => addWater(250)}>+250</Button><Button onClick={() => addWater(500)}>+500</Button></div></div>
              <Bar value={water} max={WATER_TARGET} className="mt-3" />
            </Card>
          </Section>
        </div>

        <div>
          <Section title={`Workout · ${split.day}`}>
            <Card>
              <div className="flex items-center justify-between">
                <p className="text-[15px]">{doneEx} / {split.ex.length} exercises done</p>
                <Link href="/fitness/workout" className="text-sm text-accent">Open ›</Link>
              </div>
              <Bar value={doneEx} max={split.ex.length} className="mt-2" />
              <ul className="mt-3 space-y-1 text-sm">
                {split.ex.map((e) => {
                  const ok = lifts[e.name]?.some((l) => l.date === date);
                  return <li key={e.name} className={ok ? "text-ok" : "text-muted"}>{ok ? "✓" : "○"} {e.name}</li>;
                })}
              </ul>
            </Card>
          </Section>

          <Section title="Skin and sleep">
            <Card className="flex flex-wrap items-center gap-2">
              <Chip tone={skinDone("am") ? "ok" : "warn"}>AM skin {skinDone("am") ? "done" : "pending"}</Chip>
              <Chip tone={skinDone("pm") ? "ok" : "warn"}>PM skin {skinDone("pm") ? "done" : "pending"}</Chip>
              <Chip>{sleep ? `Slept ${sleepHours(sleep)} h` : "Sleep not logged"}</Chip>
            </Card>
          </Section>

          <Section title="Weight trend">
            <Card>
              <p className="text-[15px]">{weights.length ? `${[...weights].sort((a, b) => a.date.localeCompare(b.date)).at(-1)!.kg} kg` : "No weigh-ins yet"}{trend !== null && <span className="text-muted"> · {trend > 0 ? "+" : ""}{trend} kg over last {sortedW.length} logs</span>}</p>
              {adj !== 0 && (
                <div className="mt-3 rounded-xl bg-warn-soft p-3 text-sm text-warn">
                  Weight is moving {adj > 0 ? "too slowly" : "too fast"} for your goal. Suggest {adj > 0 ? "+" : ""}{adj} kcal/day.
                  <Button className="mt-2 w-full" onClick={applyAdj}>Apply</Button>
                </div>
              )}
              <Link href="/fitness/wellbeing" className="mt-3 inline-block text-sm text-accent">Log weight ›</Link>
            </Card>
          </Section>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-3 gap-2">
        <LinkButton href="/fitness/diet">Diet</LinkButton>
        <LinkButton href="/fitness/wellbeing">Wellbeing</LinkButton>
        <LinkButton href="/fitness/workout">Workout</LinkButton>
      </div>
    </div>
  );
}
