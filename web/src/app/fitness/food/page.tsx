"use client";
import { useMemo, useState } from "react";
import { Card, PageHeader, Section, Button, Chip, Field, inputCls } from "@/components/ui";
import { setState, today, useStore, logFor, type FoodEntry } from "@/lib/store";
import { targets } from "@/lib/logic";
import { postJson } from "@/lib/api";
import { FitNav } from "../_shared";

type Est = { items: { name: string; grams: number; kcal: number; protein: number }[]; kcal: number; protein: number; confidence: "low" | "medium" | "high"; note: string };
type Tab = "recipes" | "mess" | "custom" | "photo";

function addFood(date: string, f: FoodEntry) {
  setState((d) => {
    const l = (d.logs[date] ??= { done: {}, food: [], skin: {}, notes: "" });
    l.food.push({ ...f, at: new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }) });
  });
}

// Downscale to max 1280px JPEG; returns base64 without the data: prefix.
async function toJpegBase64(file: File): Promise<string> {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, 1280 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close();
  return c.toDataURL("image/jpeg", 0.8).split(",")[1];
}

export default function FoodPage() {
  const date = today();
  const profile = useStore((s) => s.settings.profile);
  const log = useStore((s) => logFor(s, date));
  const recipes = useStore((s) => s.content.recipes);
  const mess = useStore((s) => s.content.mess);
  const [tab, setTab] = useState<Tab>("recipes");
  const [flash, setFlash] = useState("");

  const t = useMemo(() => targets(profile), [profile]);
  const eaten = useMemo(() => log.food.reduce((a, f) => ({ kcal: a.kcal + f.kcal, protein: a.protein + f.protein }), { kcal: 0, protein: 0 }), [log.food]);
  const add = (f: FoodEntry) => { addFood(date, f); setFlash(`Added ${f.name}`); setTimeout(() => setFlash(""), 1800); };

  return (
    <div>
      <PageHeader title="Log food" back={{ href: "/fitness", label: "Fitness" }} />
      <FitNav here="/fitness/food" />
      <Card className="flex items-center justify-around text-center">
        <div><p className="text-2xl font-semibold">{Math.max(0, t.protein - eaten.protein)} g</p><p className="text-[13px] text-muted">protein left</p></div>
        <div><p className="text-2xl font-semibold">{Math.max(0, t.kcal - eaten.kcal)}</p><p className="text-[13px] text-muted">kcal left</p></div>
      </Card>
      <p role="status" className="mt-2 h-5 text-center text-sm text-ok">{flash}</p>

      <div className="md:grid md:grid-cols-2 md:gap-4">
        <div>
          <div className="mb-3 flex gap-2 overflow-x-auto" role="tablist">
            {([["recipes", "My recipes"], ["mess", "Mess"], ["custom", "Custom"], ["photo", "Photo"]] as [Tab, string][]).map(([k, l]) => (
              <Chip key={k} on={tab === k} onClick={() => setTab(k)}>{l}</Chip>
            ))}
          </div>

          {tab === "recipes" && (
            <ul className="space-y-2">
              {recipes.map((r) => (
                <li key={r.name}><Card className="flex items-center justify-between gap-3">
                  <div className="min-w-0"><p className="font-medium">{r.name}</p><p className="text-sm text-muted">{r.protein} g protein · {r.kcal} kcal</p></div>
                  <Button onClick={() => add({ name: r.name, kcal: r.kcal, protein: r.protein })} aria-label={`Add ${r.name}`}>Add</Button>
                </Card></li>
              ))}
            </ul>
          )}

          {tab === "mess" && (
            <>
              <p className="mb-2 text-sm text-muted">Calories only. Mess protein is not counted.</p>
              <ul className="space-y-2">
                {mess.map((m) => (
                  <li key={m.name}><Card className="flex items-center justify-between gap-3">
                    <div className="min-w-0"><p className="font-medium">{m.name}</p><p className="text-sm text-muted">{m.kcal} kcal</p></div>
                    <Button onClick={() => add({ name: m.name, kcal: m.kcal, protein: 0 })} aria-label={`Add ${m.name}`}>Add</Button>
                  </Card></li>
                ))}
              </ul>
            </>
          )}

          {tab === "custom" && <Custom onAdd={add} />}
          {tab === "photo" && <Photo onAdd={add} />}
        </div>

        <Section title={`Today's log · ${eaten.kcal} kcal · ${eaten.protein} g`}>
          {log.food.length === 0 ? <Card className="text-center text-sm text-muted">Nothing logged yet. Tap Add on something you ate.</Card> : (
            <ul className="space-y-2">
              {log.food.map((f, i) => (
                <li key={i}><Card className="flex items-center justify-between gap-3">
                  <div className="min-w-0"><p className="truncate font-medium">{f.name}</p><p className="text-sm text-muted">{f.at ? `${f.at} · ` : ""}{f.kcal} kcal · {f.protein} g</p></div>
                  <Button variant="ghost" aria-label={`Delete ${f.name}`} onClick={() => setState((d) => { d.logs[date]?.food.splice(i, 1); })}>Delete</Button>
                </Card></li>
              ))}
            </ul>
          )}
        </Section>
      </div>
    </div>
  );
}

function Custom({ onAdd }: { onAdd: (f: FoodEntry) => void }) {
  const [name, setName] = useState(""), [kcal, setKcal] = useState(""), [protein, setProtein] = useState("");
  const k = Number(kcal), p = Number(protein || 0);
  const err = !name.trim() ? "Enter a name." : !(k > 0 && k <= 5000) ? "Calories must be 1 to 5000." : !(p >= 0 && p <= 300) ? "Protein must be 0 to 300 g." : "";
  return (
    <Card>
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (err) return; onAdd({ name: name.trim(), kcal: Math.round(k), protein: Math.round(p) }); setName(""); setKcal(""); setProtein(""); }}>
        <Field label="Name"><input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} maxLength={80} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Calories (kcal)"><input className={inputCls} inputMode="numeric" value={kcal} onChange={(e) => setKcal(e.target.value)} /></Field>
          <Field label="Protein (g)"><input className={inputCls} inputMode="numeric" value={protein} onChange={(e) => setProtein(e.target.value)} /></Field>
        </div>
        {(name || kcal) && err && <p className="text-sm text-bad">{err}</p>}
        <Button type="submit" variant="primary" disabled={!!err} className="w-full">Add to log</Button>
      </form>
    </Card>
  );
}

function Photo({ onAdd }: { onAdd: (f: FoodEntry) => void }) {
  const [hint, setHint] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [est, setEst] = useState<Est | null>(null);
  const [file, setFile] = useState<File | null>(null);

  async function run(f: File) {
    setBusy(true); setErr(""); setEst(null);
    try {
      const image = await toJpegBase64(f);
      setEst(await postJson<Est>("/api/food", { image, mediaType: "image/jpeg", hint }));
    } catch (e) { setErr(e instanceof Error ? e.message : "Could not estimate this photo."); }
    finally { setBusy(false); }
  }
  const tone = est?.confidence === "high" ? "ok" : est?.confidence === "medium" ? "warn" : "bad";

  return (
    <Card className="space-y-3">
      <Field label="Photo of your plate">
        <input type="file" accept="image/*" capture="environment" className={inputCls + " py-2"} onChange={(e) => { const f = e.target.files?.[0] ?? null; setFile(f); if (f) run(f); }} />
      </Field>
      <Field label="Hint (optional)"><input className={inputCls} value={hint} onChange={(e) => setHint(e.target.value)} placeholder="e.g. 2 rotis, paneer curry" maxLength={200} /></Field>
      {busy && <p className="text-sm text-muted" role="status">Estimating...</p>}
      {err && <div role="alert" className="rounded-xl bg-bad-soft p-3 text-sm text-bad">{err}{file && <Button className="ml-2" onClick={() => run(file)}>Retry</Button>}</div>}
      {est && (
        <div>
          <ul className="divide-y divide-line text-sm">
            {est.items.map((it, i) => <li key={i} className="flex justify-between py-2"><span>{it.name} <span className="text-muted">{it.grams} g</span></span><span className="text-muted">{Math.round(it.kcal)} kcal · {Math.round(it.protein)} g</span></li>)}
          </ul>
          <div className="mt-2 flex items-center justify-between"><p className="font-medium">Total {Math.round(est.kcal)} kcal · {Math.round(est.protein)} g</p><Chip tone={tone}>{est.confidence} confidence</Chip></div>
          {est.note && <p className="mt-1 text-sm text-muted">{est.note}</p>}
          <Button variant="primary" className="mt-3 w-full" onClick={() => { onAdd({ name: est.items.map((i) => i.name).join(", ").slice(0, 60) || "Photo meal", kcal: Math.round(est.kcal), protein: Math.round(est.protein) }); setEst(null); setFile(null); }}>Add to log</Button>
        </div>
      )}
    </Card>
  );
}
