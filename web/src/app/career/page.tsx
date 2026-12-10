"use client";
import { useMemo, useRef, useState } from "react";
import { useStore, setState, today, type Job } from "@/lib/store";
import { Card, PageHeader, Section, Button, LinkButton, Chip, Empty, Field, inputCls } from "@/components/ui";

type J = Job & { openedOn?: string };
const STATUSES = ["queued", "applied", "interview", "offer", "rejected"];
const TABS = ["Internships", "Jobs", "Challenges"] as const;
const kind = (t: string) => (/intern/i.test(t) ? "Internships" : /challenge|hackathon|contest/i.test(t) ? "Challenges" : "Jobs");
const isHttp = (u: string) => { try { return /^https?:$/.test(new URL(u).protocol); } catch { return false; } };

export default function CareerPage() {
  const jobs = useStore((s) => s.jobs) as J[];
  const [tab, setTab] = useState<(typeof TABS)[number]>("Internships");
  const [form, setForm] = useState({ title: "", company: "", url: "", deadline: "" });
  const [msg, setMsg] = useState("");
  const file = useRef<HTMLInputElement>(null);

  const count = (st: string) => jobs.filter((j) => j.status === st).length;
  const rows = useMemo(
    () => jobs.map((j, i) => ({ j, i })).filter((r) => kind(r.j.title) === tab)
      .sort((a, b) => (b.j.score ?? 0) - (a.j.score ?? 0) || (a.j.deadline || "9").localeCompare(b.j.deadline || "9")),
    [jobs, tab],
  );
  const next = useMemo(
    () => jobs.map((j, i) => ({ j, i })).filter((r) => r.j.status === "queued" && isHttp(r.j.url))
      .sort((a, b) => (b.j.score ?? 0) - (a.j.score ?? 0) || (a.j.deadline || "9").localeCompare(b.j.deadline || "9"))[0],
    [jobs],
  );

  const patch = (i: number, p: Partial<J>) => setState((d) => { Object.assign(d.jobs[i], p); });
  const setStatus = (i: number, status: string) => patch(i, { status, appliedOn: status === "applied" ? today() : jobs[i].appliedOn });
  const openNext = () => {
    if (!next) return;
    window.open(next.j.url, "_blank", "noopener,noreferrer");
    patch(next.i, { openedOn: today() });
  };

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return setMsg("Title is required.");
    if (form.url && !isHttp(form.url)) return setMsg("URL must start with http:// or https://");
    setState((d) => { d.jobs.push({ ...form, title: form.title.trim(), status: "queued", source: "manual" }); });
    setForm({ title: "", company: "", url: "", deadline: "" });
    setMsg("Added.");
  };

  const importFile = async (f?: File) => {
    if (!f) return;
    try {
      const arr: unknown = JSON.parse(await f.text());
      if (!Array.isArray(arr)) throw new Error("File must be a JSON array.");
      const seen = new Set(jobs.map((j) => j.url).filter(Boolean));
      const add: Job[] = [];
      for (const r of arr as Record<string, unknown>[]) {
        if (!r || typeof r.title !== "string" || !r.title) continue;
        const url = typeof r.url === "string" && isHttp(r.url) ? r.url : "";
        if (url && seen.has(url)) continue;
        if (url) seen.add(url);
        add.push({
          title: r.title, company: String(r.company ?? ""), url, deadline: String(r.deadline ?? ""), status: "queued", source: "scout",
          score: typeof r.score === "number" ? r.score : undefined, notes: typeof r.notes === "string" ? r.notes : undefined,
        });
      }
      setState((d) => { d.jobs.push(...add); });
      setMsg(`Imported ${add.length} of ${arr.length}.`);
    } catch (e) { setMsg(e instanceof Error ? e.message : "Bad file."); }
    if (file.current) file.current.value = "";
  };

  return (
    <div>
      <PageHeader title="Career" sub="Internships, jobs, challenges" right={
        <Button variant="primary" onClick={openNext} disabled={!next}>Open next</Button>} />
      <div className="grid grid-cols-4 gap-2 text-center">
        {["queued", "applied", "interview", "offer"].map((s) => (
          <Card key={s} className="p-3"><p className="text-xl font-semibold">{count(s)}</p><p className="text-xs capitalize text-muted">{s}</p></Card>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <LinkButton href="/career/dsa">DSA</LinkButton>
        <LinkButton href="/career/resume">Resume</LinkButton>
        <LinkButton href="/career/applications">Applications</LinkButton>
      </div>

      <div className="mt-6 md:grid md:grid-cols-[1fr_320px] md:gap-6">
        <div>
          <div className="flex gap-2" role="tablist">
            {TABS.map((t) => <Chip key={t} on={tab === t} onClick={() => setTab(t)}>{t}</Chip>)}
          </div>
          <div className="mt-3 flex flex-col gap-3">
            {rows.length === 0 && <Empty title={`No ${tab.toLowerCase()} yet`} body="Add one, or import the scout file." />}
            {rows.map(({ j, i }) => (
              <Card key={i}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium">{j.title}</p>
                    <p className="text-sm text-muted">{j.company}{j.deadline && ` · due ${j.deadline}`}</p>
                  </div>
                  {j.score != null && <Chip tone="accent">{j.score}</Chip>}
                </div>
                {j.notes && <p className="mt-2 text-sm text-muted">{j.notes}</p>}
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <select aria-label="Status" className={inputCls} value={j.status} onChange={(e) => setStatus(i, e.target.value)}>
                    {STATUSES.map((s) => <option key={s}>{s}</option>)}
                  </select>
                  {isHttp(j.url) && <a href={j.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center text-sm text-accent underline">Open</a>}
                  {j.openedOn && <Chip>opened {j.openedOn}</Chip>}
                  {j.source && <span className="text-xs text-muted">{j.source}</span>}
                </div>
              </Card>
            ))}
          </div>
        </div>

        <div>
          <Section title="Add a job">
            <form onSubmit={add} className="flex flex-col gap-3">
              <Field label="Title *"><input className={inputCls} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
              <Field label="Company"><input className={inputCls} value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} /></Field>
              <Field label="URL"><input className={inputCls} inputMode="url" value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} /></Field>
              <Field label="Deadline"><input type="date" className={inputCls} value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} /></Field>
              <Button type="submit">Add</Button>
            </form>
          </Section>
          <Section title="Import jobs file">
            <input ref={file} type="file" accept=".json,application/json" aria-label="Import jobs file" className="text-sm"
              onChange={(e) => importFile(e.target.files?.[0])} />
          </Section>
          {msg && <p role="status" className="mt-3 text-sm text-muted">{msg}</p>}
        </div>
      </div>
    </div>
  );
}
