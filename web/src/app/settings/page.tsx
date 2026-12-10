"use client";
import { useRef, useState } from "react";
import { Button, Card, Chip, Field, PageHeader, Section, inputCls } from "@/components/ui";
import { getState, replaceState, setState, useStore, type AppState } from "@/lib/store";
import { targets } from "@/lib/logic";
import { ALARM_KINDS, saveRanks, useRanks } from "../_lib/plan";

type S = AppState["settings"];
type Exam = { subj: string; date: string };
const edit = (fn: (s: S) => void) => setState((d) => fn(d.settings));
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const ACTIVITY: [number, string][] = [[1.2, "Sedentary"], [1.375, "Light"], [1.45, "Moderate (gym 5-6 d)"], [1.55, "Active"], [1.725, "Very active"]];

function Num({ value, onChange, ...rest }: { value: number; onChange: (n: number) => void } & Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange">) {
  return <input type="number" inputMode="decimal" className={inputCls} value={Number.isFinite(value) ? value : ""} onChange={(e) => onChange(Number(e.target.value))} {...rest} />;
}
const Time = ({ value, onChange, label }: { value: string; onChange: (v: string) => void; label?: string }) => <input type="time" aria-label={label} className={inputCls} value={value} onChange={(e) => onChange(e.target.value)} />;

export default function SettingsPage() {
  const s = useStore((x) => x.settings);
  const p = s.profile, d = s.day;
  const t = targets(p);
  const ranks = useRanks();
  const [msg, setMsg] = useState("");
  const file = useRef<HTMLInputElement>(null);

  const setRank = (k: string, v: number) => { saveRanks({ ...ranks, [k]: v }); };

  const exportJson = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(getState(), null, 2)], { type: "application/json" }));
    const a = document.createElement("a"); a.href = url; a.download = `tracker-backup-${new Date().toLocaleDateString("en-CA")}.json`; a.click(); URL.revokeObjectURL(url);
  };
  const importJson = async (f?: File) => {
    if (!f) return;
    try {
      const j = JSON.parse(await f.text());
      if (!j || typeof j !== "object" || !j.settings || !j.logs) throw new Error("not a tracker backup");
      if (!confirm("Replace everything on this device with this backup?")) return;
      replaceState(j); setMsg("Backup imported.");
    } catch (e) { setMsg(`Import failed: ${e instanceof Error ? e.message : "bad file"}`); }
    if (file.current) file.current.value = "";
  };
  const reset = () => { if (confirm("Delete ALL data on this device? Export a backup first. This cannot be undone.")) { localStorage.removeItem("tracker-v2"); localStorage.removeItem("alarm-ranks"); location.reload(); } };

  const move = (i: number, dir: number) => edit((x) => { const f = x.day.fillers; const j = i + dir; if (j < 0 || j >= f.length) return; [f[i], f[j]] = [f[j], f[i]]; });

  return (
    <div className="pb-4">
      <PageHeader title="Settings" sub="Everything stays on this device." />
      <div className="md:grid md:grid-cols-2 md:gap-4">
        <div>
          <Section title="Profile">
            <Card className="grid grid-cols-2 gap-3">
              <Field label="Age"><Num value={p.age} onChange={(n) => edit((x) => { x.profile.age = n; })} /></Field>
              <Field label="Height (cm)"><Num value={p.heightCm} onChange={(n) => edit((x) => { x.profile.heightCm = n; })} /></Field>
              <Field label="Weight (kg)"><Num value={p.weightKg} step="0.5" onChange={(n) => edit((x) => { x.profile.weightKg = n; })} /></Field>
              <Field label="Goal">
                <select className={inputCls} value={p.goal} onChange={(e) => edit((x) => { x.profile.goal = e.target.value; })}>
                  <option value="bulk">Lean bulk</option><option value="recomp">Recomp</option><option value="cut">Cut</option>
                </select>
              </Field>
              <div className="col-span-2"><Field label="Activity">
                <select className={inputCls} value={p.activity} onChange={(e) => edit((x) => { x.profile.activity = Number(e.target.value); })}>
                  {ACTIVITY.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
              </Field></div>
              <div className="col-span-2 grid grid-cols-4 gap-2 rounded-xl bg-soft p-3 text-center" aria-live="polite">
                {[["kcal", t.kcal], ["protein g", t.protein], ["carbs g", t.carbs], ["fat g", t.fat]].map(([l, v]) => <div key={l}><p className="text-lg font-semibold">{v}</p><p className="text-xs text-muted">{l}</p></div>)}
              </div>
            </Card>
          </Section>

          <Section title="Day times">
            <Card className="grid grid-cols-2 gap-3">
              <Field label="Wake"><Time value={d.wake} onChange={(v) => edit((x) => { x.day.wake = v; })} /></Field>
              <Field label="Sleep"><Time value={d.sleep} onChange={(v) => edit((x) => { x.day.sleep = v; })} /></Field>
              <Field label="Plan start"><Time value={d.planStart} onChange={(v) => edit((x) => { x.day.planStart = v; })} /></Field>
              <Field label="Plan end"><Time value={d.planEnd} onChange={(v) => edit((x) => { x.day.planEnd = v; })} /></Field>
              <Field label="Gym start"><Time value={d.gymStart} onChange={(v) => edit((x) => { x.day.gymStart = v; })} /></Field>
              <Field label="Gym length (min)"><Num value={d.gymMin} onChange={(n) => edit((x) => { x.day.gymMin = n; })} /></Field>
              <div className="col-span-2"><p className="mb-1 text-[13px] text-muted">Gym days</p>
                <div className="flex flex-wrap gap-2">{DAYS.map((w) => <Chip key={w} on={d.gymDays.includes(w)} onClick={() => edit((x) => { const g = x.day.gymDays; const i = g.indexOf(w); if (i >= 0) g.splice(i, 1); else g.push(w); })}>{w}</Chip>)}</div>
              </div>
            </Card>
          </Section>

          <Section title="Meals" action={<button type="button" className="min-h-11 text-sm text-accent" onClick={() => edit((x) => { x.day.meals.push({ name: "Snack", at: "17:00", min: 15, detail: "" }); })}>+ Add meal</button>}>
            <div className="space-y-2">
              {d.meals.map((m, i) => (
                <Card key={i} className="grid grid-cols-[1fr_auto] gap-2">
                  <input aria-label="Meal name" className={inputCls} value={m.name} onChange={(e) => edit((x) => { x.day.meals[i].name = e.target.value; })} />
                  <Button aria-label={`Remove ${m.name}`} onClick={() => edit((x) => { x.day.meals.splice(i, 1); })} className="!px-3 text-bad">Remove</Button>
                  <div className="col-span-2 grid grid-cols-2 gap-2">
                    <Time label="Meal time" value={m.at} onChange={(v) => edit((x) => { x.day.meals[i].at = v; })} />
                    <Num aria-label="Minutes" value={m.min} onChange={(n) => edit((x) => { x.day.meals[i].min = n; })} />
                  </div>
                </Card>
              ))}
            </div>
          </Section>
        </div>

        <div>
          <Section title="Study block order (fillers)" action={<button type="button" className="min-h-11 text-sm text-accent" onClick={() => edit((x) => { x.day.fillers.push("New topic"); })}>+ Add</button>}>
            <Card className="space-y-2">
              {d.fillers.map((f, i) => (
                <div key={i} className="flex items-center gap-1">
                  <input aria-label={`Filler ${i + 1}`} className={`${inputCls} min-w-0 flex-1`} value={f} onChange={(e) => edit((x) => { x.day.fillers[i] = e.target.value; })} />
                  <Button aria-label="Move up" onClick={() => move(i, -1)} disabled={i === 0} className="!px-3">↑</Button>
                  <Button aria-label="Move down" onClick={() => move(i, 1)} disabled={i === d.fillers.length - 1} className="!px-3">↓</Button>
                  <Button aria-label="Remove" onClick={() => edit((x) => { x.day.fillers.splice(i, 1); })} className="!px-3 text-bad">×</Button>
                </div>
              ))}
              <p className="text-xs text-muted">Gaps between classes fill with these in order. An empty list falls back to “Study”.</p>
            </Card>
          </Section>

          <Section title="Weekly food budget">
            <Card><Field label="Rupees per week"><Num value={s.budgetWeek} step="50" onChange={(n) => edit((x) => { x.budgetWeek = n; })} /></Field></Card>
          </Section>

          <Section title="Exam dates" action={<button type="button" className="min-h-11 text-sm text-accent" onClick={() => edit((x) => { (x.exams as Exam[]).push({ subj: "", date: new Date().toLocaleDateString("en-CA") }); })}>+ Add exam</button>}>
            <div className="space-y-2">
              {(s.exams as Exam[]).length === 0 && <Card className="text-sm text-muted">No exams yet. Exam mode turns on {s.examLead} days before the next one.</Card>}
              {(s.exams as Exam[]).map((e, i) => (
                <Card key={i} className="grid grid-cols-[1fr_auto] gap-2">
                  <input aria-label="Subject" placeholder="Subject" className={inputCls} value={e.subj} onChange={(ev) => edit((x) => { (x.exams as Exam[])[i].subj = ev.target.value; })} />
                  <Button aria-label="Remove exam" onClick={() => edit((x) => { (x.exams as Exam[]).splice(i, 1); })} className="!px-3 text-bad">Remove</Button>
                  <input type="date" aria-label="Exam date" className={`${inputCls} col-span-2`} value={e.date} onChange={(ev) => edit((x) => { (x.exams as Exam[])[i].date = ev.target.value; })} />
                </Card>
              ))}
            </div>
          </Section>

          <Section title="Alerts per block type">
            <Card className="space-y-2">
              {ALARM_KINDS.map((k) => (
                <div key={k} className="flex items-center justify-between gap-3">
                  <span className="text-[15px] capitalize">{k === "review" ? "Day review" : k}</span>
                  <select aria-label={`Alert for ${k}`} className={inputCls} value={ranks[k] ?? 1} onChange={(e) => setRank(k, Number(e.target.value))}>
                    <option value={3}>Alarm</option><option value={2}>Notify</option><option value={1}>Silent</option>
                  </select>
                </div>
              ))}
              <p className="text-xs text-muted">Exam study blocks always alarm. Ranks are shown on Home and Today.</p>
            </Card>
          </Section>

          <Section title="Data">
            <Card className="space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <Button onClick={exportJson}>Export backup</Button>
                <Button onClick={() => file.current?.click()}>Import backup</Button>
              </div>
              <input ref={file} type="file" accept="application/json,.json" className="hidden" onChange={(e) => importJson(e.target.files?.[0])} />
              <Button onClick={reset} className="w-full text-bad">Reset all data</Button>
              {msg && <p role="status" className="text-sm text-muted">{msg}</p>}
            </Card>
          </Section>
        </div>
      </div>
    </div>
  );
}
