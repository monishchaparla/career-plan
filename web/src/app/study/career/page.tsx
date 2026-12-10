"use client";
import Link from "next/link";
import { useMemo } from "react";
import { Bar, Card, LinkButton, PageHeader, Section } from "@/components/ui";
import { setState, useStore } from "@/lib/store";
import { careerId, type Roadmap } from "../lib";

export default function Career() {
  const content = useStore((s) => s.content);
  const progress = useStore((s) => s.progress);
  const road = content.roadmap as unknown as Roadmap;
  const { done, total, next } = useMemo(() => {
    let d = 0, t = 0;
    const n: { pi: number; i: number; title: string }[] = [];
    road.forEach((p, pi) => p.items.forEach((title, i) => { t++; if (progress[`road:${pi}:${i}`]) d++; else if (n.length < 3) n.push({ pi, i, title }); }));
    return { done: d, total: t, next: n };
  }, [road, progress]);
  const toggle = (k: string) => setState((d) => { d.progress[k] = !d.progress[k]; });

  return (
    <div>
      <PageHeader title="Career growth" sub={`${done} of ${total} items done`} back={{ href: "/study", label: "Study" }} />
      <Bar value={done} max={total} />
      <div className="mt-4 flex flex-wrap gap-2">
        <LinkButton href="/career/dsa">DSA practice</LinkButton>
        <LinkButton href="/study/sources">Sources</LinkButton>
      </div>
      <Section title="Learn next">
        {next.length === 0 ? <Card><p className="text-sm text-muted">Roadmap complete.</p></Card> : (
          <ul className="flex flex-col gap-2">
            {next.map((n) => (
              <li key={`${n.pi}:${n.i}`}><Link href={`/study/lesson/${careerId(n.pi, n.i)}`} className="flex min-h-11 items-center justify-between rounded-2xl border border-line bg-card p-4"><span className="font-medium">{n.title}</span><span className="text-[13px] text-accent">Start ›</span></Link></li>
            ))}
          </ul>
        )}
      </Section>
      <div className="md:grid md:grid-cols-2 md:gap-4">
        {road.map((p, pi) => (
          <Section key={pi} title={p.phase}>
            <Card className="p-2">
              <ul>
                {p.items.map((it, i) => {
                  const k = `road:${pi}:${i}`;
                  return (
                    <li key={i} className="flex items-center gap-1">
                      <label className="flex min-h-11 w-11 flex-none cursor-pointer items-center justify-center"><input type="checkbox" className="h-5 w-5 accent-[var(--accent)]" checked={!!progress[k]} onChange={() => toggle(k)} aria-label={`Done: ${it}`} /></label>
                      <Link href={`/study/lesson/${careerId(pi, i)}`} className={`flex min-h-11 flex-1 items-center text-[15px] ${progress[k] ? "text-muted line-through" : ""}`}>{it}</Link>
                    </li>
                  );
                })}
              </ul>
            </Card>
          </Section>
        ))}
      </div>
    </div>
  );
}
