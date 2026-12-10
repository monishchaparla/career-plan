"use client";
import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useStore, setState, today, type DsaProblem } from "@/lib/store";
import { streamPost } from "@/lib/api";
import { Card, PageHeader, Button, LinkButton, Chip, Empty, inputCls } from "@/components/ui";

const STATUSES = ["todo", "trying", "solved", "revisit"] as const;
const HELP = [[1, "Hint 1 (nudge)"], [2, "Hint 2 (approach)"], [3, "Hint 3 (pseudocode)"], [4, "Full solution"]] as const;

// Safe renderer: ``` fences become <pre>, everything else is plain pre-wrapped text.
function Rich({ text }: { text: string }) {
  return (
    <div className="flex flex-col gap-2 text-[15px]">
      {text.split(/```/).map((part, i) =>
        i % 2 ? <pre key={i} className="overflow-x-auto rounded-xl bg-soft p-3 text-[13px]"><code>{part.replace(/^[\w+#-]*\n/, "")}</code></pre>
          : part.trim() && <p key={i} className="whitespace-pre-wrap">{part.trim()}</p>)}
    </div>
  );
}

export default function SolvePage() {
  const { slug } = useParams<{ slug: string }>();
  const p = useStore((s) => s.dsa[slug]);
  const [attempt, setAttempt] = useState("");
  const [lang, setLang] = useState("C++");
  const [hints, setHints] = useState<Record<number, string>>({});
  const [level, setLevel] = useState(0);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [refreshErr, setRefreshErr] = useState("");

  if (!p) return <div><PageHeader title="Problem" back={{ href: "/career/dsa", label: "DSA" }} /><Empty title="Not in your list" body="Add it from the DSA page first." action={<LinkButton href="/career/dsa">Go to DSA</LinkButton>} /></div>;

  const patch = (x: Partial<DsaProblem>) => setState((d) => { Object.assign(d.dsa[slug], x, { updated: today() }); });

  const help = async (l: number) => {
    if (l === 4 && !confirm("Full solution spoils the problem. Show it?")) return;
    setLevel(l); setBusy(true); setErr("");
    try {
      await streamPost("/api/hint", { title: p.title, content: p.content, level: l, attempt, language: lang }, (t) => setHints((h) => ({ ...h, [l]: t })));
    } catch (e) { setErr(e instanceof Error ? e.message : "Request failed"); }
    setBusy(false);
  };

  const refresh = async () => {
    setRefreshErr("");
    try {
      const r = await fetch(`/api/leetcode?slug=${encodeURIComponent(slug)}`);
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? "Fetch failed");
      patch({ title: j.title, difficulty: j.difficulty, tags: j.tags, content: j.content, hints: j.hints });
    } catch (e) { setRefreshErr(e instanceof Error ? e.message : "Fetch failed"); }
  };

  const ask = `/ask?context=${encodeURIComponent(`LeetCode ${p.title}: ${(p.content ?? "").slice(0, 1500)}`)}`;

  return (
    <div>
      <PageHeader title={p.title} sub={p.difficulty} back={{ href: "/career/dsa", label: "DSA" }}
        right={<a href={`https://leetcode.com/problems/${slug}/`} target="_blank" rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center rounded-xl border border-inv bg-inv px-4 text-[15px] font-medium text-inv-fg">Open on LeetCode</a>} />
      <div className="flex flex-wrap gap-2" role="group" aria-label="Status">
        {STATUSES.map((s) => <Chip key={s} on={p.status === s} onClick={() => patch({ status: s })}>{s}</Chip>)}
      </div>

      <div className="mt-4 md:grid md:grid-cols-2 md:gap-6">
        <div>
          <Card>
            {p.content ? <p className="whitespace-pre-wrap text-[15px]">{p.content}</p> : <p className="text-sm text-muted">No statement saved. Open it on LeetCode or refresh.</p>}
            {p.tags && p.tags.length > 0 && <div className="mt-3 flex flex-wrap gap-2">{p.tags.map((t) => <Chip key={t}>{t}</Chip>)}</div>}
          </Card>
          {p.hints && p.hints.length > 0 && (
            <Card className="mt-3">
              <details><summary className="min-h-11 cursor-pointer py-2 text-sm font-medium">LeetCode&apos;s own hints ({p.hints.length})</summary>
                <ol className="ml-5 list-decimal text-sm">{p.hints.map((h, i) => <li key={i} className="mt-1">{h}</li>)}</ol>
              </details>
            </Card>
          )}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Button onClick={refresh}>Refresh from LeetCode</Button>
            {refreshErr && <span role="alert" className="text-sm text-bad">{refreshErr}</span>}
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-3 md:mt-0">
          <label className="flex flex-col gap-1 text-[13px] text-muted">My attempt / where I&apos;m stuck
            <textarea className={`${inputCls} min-h-28 py-2`} value={attempt} onChange={(e) => setAttempt(e.target.value)} />
          </label>
          <div className="flex flex-wrap gap-2">
            <select aria-label="Language" className={inputCls} value={lang} onChange={(e) => setLang(e.target.value)}>
              {["C++", "Python", "Java"].map((l) => <option key={l}>{l}</option>)}
            </select>
            {HELP.map(([l, label]) => <Button key={l} disabled={busy} onClick={() => help(l)}>{label}</Button>)}
          </div>
          <div aria-live="polite">
            {err && <p role="alert" className="text-sm text-bad">{err} <button type="button" className="underline" onClick={() => help(level)}>Retry</button></p>}
            {busy && !hints[level] && <p className="text-sm text-muted">Thinking…</p>}
            {level > 0 && hints[level] && <Card><Rich text={hints[level]} /></Card>}
          </div>
          <Link href={ask} className="inline-flex min-h-11 items-center text-sm text-accent underline">Ask a doubt</Link>
          <label className="flex flex-col gap-1 text-[13px] text-muted">Notes (autosaved)
            <textarea className={`${inputCls} min-h-24 py-2`} value={p.notes} onChange={(e) => patch({ notes: e.target.value })} />
          </label>
        </div>
      </div>
    </div>
  );
}
