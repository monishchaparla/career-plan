"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { useStore, setState, today, type DsaProblem } from "@/lib/store";
import { Card, PageHeader, Section, Button, Chip, Empty, Field, inputCls } from "@/components/ui";

const STATUSES = ["todo", "trying", "solved", "revisit"] as const;
const SHEET: [string, string[]][] = [
  ["Arrays", ["Array"]], ["Hashing", ["Hash Table"]], ["Two pointers", ["Two Pointers"]], ["Sliding window", ["Sliding Window"]],
  ["Binary search", ["Binary Search"]], ["Recursion", ["Recursion", "Backtracking"]], ["Linked list", ["Linked List"]],
  ["Stack/Queue", ["Stack", "Queue", "Monotonic Stack"]], ["Trees", ["Tree", "Binary Tree", "Binary Search Tree"]],
  ["Graphs", ["Graph", "Breadth-First Search", "Depth-First Search"]], ["DP", ["Dynamic Programming"]], ["Greedy", ["Greedy"]], ["Tries", ["Trie"]],
];
const tone = { todo: undefined, trying: "warn", solved: "ok", revisit: "bad" } as const;

export default function DsaPage() {
  const dsa = useStore((s) => s.dsa);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [manual, setManual] = useState(false);
  const [mTitle, setMTitle] = useState("");
  const [fStatus, setFStatus] = useState("all");
  const [fTag, setFTag] = useState("all");

  const list = useMemo(() => Object.values(dsa), [dsa]);
  const tags = useMemo(() => [...new Set(list.flatMap((p) => p.tags ?? []))].sort(), [list]);
  const shown = list.filter((p) => (fStatus === "all" || p.status === fStatus) && (fTag === "all" || p.tags?.includes(fTag)));
  const solved = list.filter((p) => p.status === "solved").length;

  const slugOf = (s: string) => s.trim().replace(/^https?:\/\/leetcode\.com\/problems\//, "").replace(/[/?#].*$/, "").toLowerCase();

  const save = (p: Partial<DsaProblem> & { slug: string; title: string }) =>
    setState((d) => { d.dsa[p.slug] = { ...d.dsa[p.slug], ...p, status: p.status ?? d.dsa[p.slug]?.status ?? "todo", notes: p.notes ?? d.dsa[p.slug]?.notes ?? "", updated: today() }; });

  const add = async () => {
    const slug = slugOf(input);
    if (!/^[a-z0-9-]{1,100}$/.test(slug)) return setErr("Paste a LeetCode link or slug like two-sum.");
    setBusy(true); setErr("");
    try {
      const r = await fetch(`/api/leetcode?slug=${encodeURIComponent(slug)}`);
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? "Fetch failed");
      save({ slug: j.slug, title: j.title, difficulty: j.difficulty, tags: j.tags, content: j.content, hints: j.hints });
      setInput(""); setManual(false);
    } catch (e) {
      setErr((e instanceof Error ? e.message : "Fetch failed") + " Add it by hand below.");
      setManual(true);
    }
    setBusy(false);
  };

  const addManual = () => {
    const slug = slugOf(input);
    if (!mTitle.trim() || !/^[a-z0-9-]{1,100}$/.test(slug)) return setErr("Manual add needs a title and a valid slug.");
    save({ slug, title: mTitle.trim() });
    setInput(""); setMTitle(""); setManual(false); setErr("");
  };

  return (
    <div>
      <PageHeader title="DSA" sub={`${solved} solved of ${list.length}`} back={{ href: "/career", label: "Career" }} />
      <Card>
        <Field label="LeetCode link or slug">
          <div className="flex gap-2">
            <input className={`${inputCls} min-w-0 flex-1`} value={input} placeholder="two-sum" onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && add()} />
            <Button variant="primary" onClick={add} disabled={busy || !input.trim()}>{busy ? "Fetching" : "Add"}</Button>
          </div>
        </Field>
        {err && <p role="alert" className="mt-2 text-sm text-bad">{err}</p>}
        {manual && (
          <div className="mt-3 flex gap-2">
            <input className={`${inputCls} min-w-0 flex-1`} aria-label="Title" placeholder="Title" value={mTitle} onChange={(e) => setMTitle(e.target.value)} />
            <Button onClick={addManual}>Save by hand</Button>
          </div>
        )}
        <div className="mt-3 flex flex-wrap gap-3 text-sm">
          <a className="text-accent underline" href="https://leetcode.com/problemset/" target="_blank" rel="noopener noreferrer">LeetCode problemset</a>
          <a className="text-accent underline" href="https://takeuforward.org/strivers-a2z-dsa-course/strivers-a2z-dsa-course-sheet-2" target="_blank" rel="noopener noreferrer">Striver A2Z sheet</a>
        </div>
      </Card>

      <div className="mt-6 md:grid md:grid-cols-[1fr_280px] md:gap-6">
        <div>
          <div className="flex flex-wrap gap-2">
            {["all", ...STATUSES].map((s) => <Chip key={s} on={fStatus === s} onClick={() => setFStatus(s)}>{s}</Chip>)}
          </div>
          {tags.length > 0 && (
            <select aria-label="Filter by tag" className={`${inputCls} mt-2`} value={fTag} onChange={(e) => setFTag(e.target.value)}>
              <option value="all">All tags</option>
              {tags.map((t) => <option key={t}>{t}</option>)}
            </select>
          )}
          <div className="mt-3 flex flex-col gap-2">
            {shown.length === 0 && <Empty title="No problems" body="Add a LeetCode link above." />}
            {shown.map((p) => (
              <Link key={p.slug} href={`/career/dsa/${p.slug}`} className="block">
                <Card className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{p.title}</p>
                    <p className="truncate text-xs text-muted">{p.difficulty} {p.tags?.slice(0, 3).join(" · ")}</p>
                  </div>
                  <Chip tone={tone[p.status]}>{p.status}</Chip>
                </Card>
              </Link>
            ))}
          </div>
        </div>
        <Section title="Striver A2Z order">
          <ol className="flex flex-col gap-1.5">
            {SHEET.map(([name, tg], i) => {
              const all = list.filter((p) => p.tags?.some((t) => tg.includes(t)));
              return (
                <li key={name}>
                  <button type="button" onClick={() => { setFTag(tg.find((t) => tags.includes(t)) ?? "all"); }}
                    className="flex min-h-11 w-full items-center justify-between rounded-xl border border-line bg-card px-3 text-sm">
                    <span>{i + 1}. {name}</span>
                    <span className="text-muted">{all.filter((p) => p.status === "solved").length}/{all.length}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </Section>
      </div>
    </div>
  );
}
