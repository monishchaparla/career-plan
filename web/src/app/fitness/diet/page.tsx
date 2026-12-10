"use client";
import { useMemo, useState } from "react";
import { Card, PageHeader, Section, Button, Chip, Field, inputCls } from "@/components/ui";
import { setState, useStore } from "@/lib/store";
import { targets, groceryList } from "@/lib/logic";
import { FitNav, weekKey } from "../_shared";

type When = "today" | "week" | "always";
const WHEN_LABEL: Record<When, string> = { today: "Buy today", week: "This week", always: "Every week" };

export default function DietPage() {
  const wk = weekKey();
  const settings = useStore((s) => s.settings);
  const pantry = useStore((s) => s.content.pantry);
  const recipes = useStore((s) => s.content.recipes);
  const products = useStore((s) => s.content.products);
  const progress = useStore((s) => s.progress);
  const [open, setOpen] = useState<string | null>(null);
  const [name, setName] = useState(""), [price, setPrice] = useState(""), [when, setWhen] = useState<When>("week");

  const t = useMemo(() => targets(settings.profile), [settings.profile]);
  const override = settings.budgetOverride?.[wk];
  const budget = override ?? settings.budgetWeek;
  const extras = useMemo(() => (settings.extraGroceries ?? []).map((x, i) => ({ ...x, i })).filter((x) => x.when === "always" || x.week === wk), [settings.extraGroceries, wk]);
  const extrasCost = extras.reduce((a, x) => a + x.price, 0);
  const autoBudget = budget - settings.fixedWeeklyCost - extrasCost;
  const g = useMemo(() => groceryList(pantry, Math.max(0, autoBudget), t.protein - 10), [pantry, autoBudget, t.protein]);
  const total = settings.fixedWeeklyCost + extrasCost + g.cost;

  const setBudget = (v: number | null) => setState((d) => {
    const o = (d.settings.budgetOverride ??= {});
    if (v === null) delete o[wk]; else o[wk] = Math.max(0, v);
  });
  const toggle = (key: string) => setState((d) => { d.progress[key] = !d.progress[key]; });
  const p = Number(price);
  const formErr = !name.trim() ? "Enter an item name." : !(p > 0 && p <= 10000) ? "Price must be 1 to 10000." : "";

  return (
    <div>
      <PageHeader title="Diet and groceries" back={{ href: "/fitness", label: "Fitness" }} />
      <FitNav here="/fitness/diet" />
      <Card>
        <p className="text-[13px] text-muted">Daily targets</p>
        <div className="mt-1 grid grid-cols-4 gap-2 text-center">
          {([["kcal", t.kcal, ""], ["protein", t.protein, " g"], ["carbs", t.carbs, " g"], ["fat", t.fat, " g"]] as [string, number, string][]).map(([l, v, u]) => (
            <div key={l}><p className="text-lg font-semibold">{v}{u}</p><p className="text-[12px] text-muted">{l}</p></div>
          ))}
        </div>
        <p className="mt-2 text-[13px] text-muted">Mess covers rice, curd and sambar calories. Your own cooking covers protein.</p>
      </Card>

      <Section title={`Budget, week of ${wk}`}>
        <Card>
          <div className="flex items-center justify-between gap-2">
            <Button aria-label="Decrease budget by 50 rupees" onClick={() => setBudget(budget - 50)}>-50</Button>
            <p className="text-2xl font-semibold">Rs {budget}</p>
            <Button aria-label="Increase budget by 50 rupees" onClick={() => setBudget(budget + 50)}>+50</Button>
          </div>
          <div className="mt-2 flex items-center justify-between text-sm text-muted">
            <span>{override === undefined ? "Default budget" : `This week only (default Rs ${settings.budgetWeek})`}</span>
            {override !== undefined && <button type="button" className="min-h-11 text-accent" onClick={() => setBudget(null)}>default</button>}
          </div>
          <p className="text-sm text-muted">Fixed (oil, masala, onions): Rs {settings.fixedWeeklyCost} · Your extras: Rs {extrasCost}</p>
          <p role="status" className={`mt-2 rounded-xl p-3 text-sm ${autoBudget < 0 ? "bg-bad-soft text-bad" : "bg-ok-soft text-ok"}`}>
            {autoBudget < 0 ? `Over by Rs ${-autoBudget} before any auto items. Raise the budget or drop an extra.` : `Fits. Rs ${autoBudget} left for the auto list; total Rs ${total} of ${budget}.`}
          </p>
        </Card>
      </Section>

      <div className="md:grid md:grid-cols-2 md:gap-4">
        <div>
          <Section title={`Grocery list · ~${g.proteinPerDay} g protein/day`}>
            <Card>
              {g.list.length === 0 ? <p className="text-sm text-muted">Nothing fits the budget left.</p> : (
                <ul className="divide-y divide-line">
                  {g.list.map((it) => {
                    const key = `grocery:${wk}:${it.name}`;
                    return (
                      <li key={it.name}><label className="flex min-h-11 items-center gap-3 py-2">
                        <input type="checkbox" className="size-5 accent-[var(--accent)]" checked={!!progress[key]} onChange={() => toggle(key)} />
                        <span className={`flex-1 ${progress[key] ? "text-muted line-through" : ""}`}>{it.name}{it.units > 1 ? ` x${it.units}` : ""}</span>
                        <span className="text-sm text-muted">Rs {it.cost}</span>
                      </label></li>
                    );
                  })}
                </ul>
              )}
              {g.shortfall > 0 && <p className="mt-2 rounded-xl bg-warn-soft p-3 text-sm text-warn">Short by about {g.shortfall} g protein/day at this budget. Add eggs or soya if you can.</p>}
              <p className="mt-2 text-sm text-muted">Auto items Rs {g.cost}</p>
            </Card>
          </Section>

          <Section title="Your extra items">
            <Card>
              {extras.length > 0 && (
                <ul className="mb-3 divide-y divide-line">
                  {extras.map((x) => {
                    const key = `grocery:${wk}:extra:${x.name}`;
                    return (
                      <li key={x.i} className="flex min-h-11 items-center gap-3 py-2">
                        <input aria-label={`Bought ${x.name}`} type="checkbox" className="size-5 accent-[var(--accent)]" checked={!!progress[key]} onChange={() => toggle(key)} />
                        <span className={`flex-1 ${progress[key] ? "text-muted line-through" : ""}`}>{x.name} <span className="text-[12px] text-muted">{WHEN_LABEL[x.when]}</span></span>
                        <span className="text-sm text-muted">Rs {x.price}</span>
                        <Button variant="ghost" aria-label={`Remove ${x.name}`} onClick={() => setState((d) => { d.settings.extraGroceries?.splice(x.i, 1); })}>Remove</Button>
                      </li>
                    );
                  })}
                </ul>
              )}
              <form className="space-y-3" onSubmit={(e) => {
                e.preventDefault(); if (formErr) return;
                setState((d) => { (d.settings.extraGroceries ??= []).push({ name: name.trim(), price: Math.round(p), when, week: wk }); });
                setName(""); setPrice("");
              }}>
                <div className="grid grid-cols-[1fr_6rem] gap-3">
                  <Field label="Item"><input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} maxLength={60} /></Field>
                  <Field label="Price (Rs)"><input className={inputCls} inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value)} /></Field>
                </div>
                <div className="flex flex-wrap gap-2">{(Object.keys(WHEN_LABEL) as When[]).map((w) => <Chip key={w} on={when === w} onClick={() => setWhen(w)}>{WHEN_LABEL[w]}</Chip>)}</div>
                {(name || price) && formErr && <p className="text-sm text-bad">{formErr}</p>}
                <Button type="submit" variant="primary" disabled={!!formErr} className="w-full">Add item</Button>
              </form>
            </Card>
          </Section>
        </div>

        <div>
          <Section title="Recipes (no fridge, induction + kadai)">
            <ul className="space-y-2">
              {recipes.map((r) => (
                <li key={r.name}><Card>
                  <button type="button" aria-expanded={open === r.name} onClick={() => setOpen(open === r.name ? null : r.name)} className="flex min-h-11 w-full items-center justify-between gap-2 text-left">
                    <span><span className="block font-medium">{r.name}</span><span className="text-sm text-muted">{r.protein} g protein · {r.kcal} kcal</span></span>
                    <span className="text-muted" aria-hidden="true">{open === r.name ? "−" : "+"}</span>
                  </button>
                  {open === r.name && <p className="mt-2 text-sm">{r.how}</p>}
                </Card></li>
              ))}
            </ul>
          </Section>

          <Section title="Brands to compare">
            <Card>
              <ul className="space-y-2 text-sm">{products.map((x) => <li key={x.item}><span className="font-medium">{x.item}:</span> <span className="text-muted">{x.candidates}</span></li>)}</ul>
              <p className="mt-3 text-[13px] text-warn">Check current rating before buying.</p>
            </Card>
          </Section>
        </div>
      </div>
    </div>
  );
}
