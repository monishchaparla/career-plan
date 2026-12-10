"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useMemo, useState, useSyncExternalStore } from "react";
import { Button, Card, Chip, Empty, LinkButton, PageHeader, YouTube } from "@/components/ui";
import { postJson } from "@/lib/api";
import { setState, useStore } from "@/lib/store";
import { generateLesson, resolveTopic } from "../../lib";
import { Animation, Quiz } from "./player";

const TABS = ["Learn", "Animate", "Watch", "Visualize", "Read", "Practice", "Check", "Sources"] as const;
const subHash = (f: () => void) => { window.addEventListener("hashchange", f); return () => window.removeEventListener("hashchange", f); };
const getHash = () => decodeURIComponent(location.hash.slice(1));

export default function LessonPage() {
  const { id: raw } = useParams<{ id: string }>();
  const state = useStore((s) => s);
  const r = useMemo(() => resolveTopic(state, raw), [state, raw]);
  const hash = useSyncExternalStore(subHash, getHash, () => "");
  const tab = (TABS as readonly string[]).includes(hash) ? hash : "Learn";
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [vidBusy, setVidBusy] = useState(false);
  const [vidErr, setVidErr] = useState("");
  const [copied, setCopied] = useState(false);

  if (!r) return <Empty title="Topic not found" body="The syllabus may have changed." action={<LinkButton href="/study">Back to study</LinkButton>} />;
  const lesson = state.lessons[r.id];
  const done = !!state.progress[r.doneKey];

  async function gen(fresh = false) {
    if (!r) return;
    setBusy(true); setErr("");
    try { await generateLesson(r, { fresh }); } catch (e) { setErr(e instanceof Error ? e.message : "Failed"); }
    setBusy(false);
  }
  const regen = () => { if (confirm("Regenerate this lesson? The current one is replaced by a new AI-written one.")) gen(true); };

  const header = <PageHeader title={r.title} sub={`${r.subject} · ${r.unit}`} back={r.back} />;
  if (!lesson) {
    return (
      <div>
        {header}
        <Card className="text-center">
          <p className="text-sm text-muted">Lessons written by Claude load instantly. For topics not written yet, the free AI (Gemini) writes one with an animation, video pick, practice and quiz.</p>
          <Button variant="primary" className="mt-3 w-full" onClick={() => gen()} disabled={busy}>{busy ? "Writing lesson… (up to a minute)" : "Get lesson"}</Button>
          {err && <p className="mt-3 text-sm text-bad" role="alert">{err} <button type="button" className="underline" onClick={() => gen()}>Retry</button></p>}
        </Card>
      </div>
    );
  }

  const vkey = `lesson:${r.id}`;
  const vid = state.videos[vkey];
  async function findVideo() {
    setVidBusy(true); setVidErr("");
    try {
      const v = await postJson<{ youtubeId: string; title?: string; channel?: string }>("/api/video", { query: lesson.video?.query ?? `${r!.title} explained`, kind: "lesson" });
      setState((d) => { d.videos[vkey] = v; });
    } catch (e) { setVidErr(e instanceof Error ? e.message : "Failed"); }
    setVidBusy(false);
  }
  const ytSearch = `https://www.youtube.com/results?search_query=${encodeURIComponent(lesson.video?.query ?? r.title)}`;
  const code = lesson.practice?.code;
  const isPy = /python/i.test(lesson.practice?.language ?? "");
  const vis = lesson.visual;
  const askHref = `/ask?context=${encodeURIComponent(`Topic: ${lesson.title}. ${lesson.simple.slice(0, 600)}`)}`;
  const markDone = () => setState((d) => { d.progress[r.doneKey] = true; });

  return (
    <div>
      {header}
      {lesson.by && <p className="-mt-2 mb-3 text-xs text-muted">Written by {lesson.by}</p>}
      <div role="tablist" aria-label="Lesson sections" className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {TABS.map((t) => (
          <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => { location.hash = t; }}
            className={`min-h-11 flex-none rounded-full border px-4 text-[15px] ${tab === t ? "border-inv bg-inv font-bold text-inv-fg" : "border-line bg-card text-fg"}`}>{t}</button>
        ))}
      </div>

      <div role="tabpanel">
        {tab === "Learn" && (
          <div className="md:grid md:grid-cols-2 md:gap-4">
            <Card><h2 className="text-[13px] font-medium text-muted">In simple words</h2><p className="mt-2 whitespace-pre-line text-[15px] leading-relaxed">{lesson.simple}</p></Card>
            {lesson.analogy && <Card className="mt-3 md:mt-0"><h2 className="text-[13px] font-medium text-muted">Analogy</h2><p className="mt-2 text-[15px] leading-relaxed">{lesson.analogy}</p></Card>}
          </div>
        )}
        {tab === "Animate" && <Animation key={lesson.generatedAt} steps={lesson.animation ?? []} />}
        {tab === "Watch" && (
          <div>
            {vid ? <><YouTube id={vid.youtubeId} title={vid.title ?? lesson.title} start={lesson.video?.start} end={lesson.video?.end} /><p className="mt-2 text-sm text-muted">{vid.title} {vid.channel && `· ${vid.channel}`}</p></> : (
              <Card>
                {lesson.video?.why && <p className="text-sm text-muted">{lesson.video.why}</p>}
                <Button variant="primary" className="mt-3 w-full" onClick={findVideo} disabled={vidBusy}>{vidBusy ? "Searching…" : "Find the best video"}</Button>
                {vidErr && <p className="mt-3 text-sm text-bad" role="alert">{vidErr}</p>}
                {vidErr && <LinkButton href={ytSearch} external className="mt-2 w-full">Search on YouTube</LinkButton>}
              </Card>
            )}
          </div>
        )}
        {tab === "Visualize" && (
          <div className="flex flex-col gap-3">
            {vis && /^https:\/\//.test(vis.url) ? (
              vis.embeddable ? (
                <Card>
                  <iframe src={vis.url} title={vis.name} sandbox="allow-scripts allow-same-origin allow-forms" loading="lazy" className="h-96 w-full rounded-xl border border-line" />
                  <p className="mt-2 text-sm text-muted">{vis.why}</p>
                  <LinkButton href={vis.url} external className="mt-2">Open full</LinkButton>
                </Card>
              ) : (
                <Card><p className="text-sm text-muted">{vis.why}</p><LinkButton href={vis.url} external variant="primary" className="mt-3 w-full">Open {vis.name}</LinkButton></Card>
              )
            ) : <Card><p className="text-sm text-muted">No visualiser suggested for this topic.</p></Card>}
            {isPy && code && <LinkButton href={`https://pythontutor.com/visualize.html#code=${encodeURIComponent(code)}&py=3`} external>Run this code in Python Tutor</LinkButton>}
          </div>
        )}
        {tab === "Read" && (
          <ul className="flex flex-col gap-2">
            {(lesson.read ?? []).map((x, k) => (
              <li key={k}><Card><p className="font-medium">{x.book}</p><p className="text-sm text-muted">{x.section}</p>{x.free && (/^https?:\/\//.test(x.free) ? <a href={x.free} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block text-sm text-accent underline">Free: open</a> : <p className="mt-1 text-sm">Free: {x.free}</p>)}</Card></li>
            ))}
          </ul>
        )}
        {tab === "Practice" && (
          <div className="flex flex-col gap-3">
            <Card><h2 className="text-[13px] font-medium text-muted">Task</h2><p className="mt-1 text-[15px]">{lesson.practice?.task}</p></Card>
            {code && (
              <Card>
                <div className="flex items-center justify-between"><span className="text-[13px] text-muted">{lesson.practice.language}</span>
                  <Button onClick={async () => { await navigator.clipboard.writeText(code); setCopied(true); setTimeout(() => setCopied(false), 1500); }}>{copied ? "Copied" : "Copy"}</Button></div>
                <pre className="mt-2 overflow-x-auto rounded-xl bg-soft p-3 font-mono text-sm"><code>{code}</code></pre>
              </Card>
            )}
            <div className="flex flex-wrap gap-2">{(lesson.practice?.links ?? []).filter((l) => /^https:\/\//.test(l.url)).map((l, k) => <LinkButton key={k} href={l.url} external>{l.name}</LinkButton>)}</div>
          </div>
        )}
        {tab === "Check" && <Quiz key={lesson.generatedAt} id={r.id} subject={r.code} quiz={lesson.quiz ?? []} done={done} onDone={markDone} />}
        {tab === "Sources" && (
          <ul className="flex flex-col gap-2">
            {[...(lesson.sources ?? [])].sort((a, b) => b.score - a.score).map((s, k) => (
              <li key={k}><Card>
                <div className="flex items-start justify-between gap-2"><p className="font-medium">{s.name}</p><span className="text-[13px] text-muted">{s.score}/30</span></div>
                <div className="mt-1"><Chip>{s.type}</Chip></div>
                <p className="mt-2 text-sm text-muted">{s.why}</p>
                {/^https:\/\//.test(s.url) && <a href={s.url} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block min-h-11 py-2 text-sm text-accent underline">Open source</a>}
              </Card></li>
            ))}
          </ul>
        )}
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-2">
        <Link href={askHref} className="inline-flex min-h-11 items-center rounded-xl border border-line bg-card px-4 text-[15px] font-medium">Ask AI about this</Link>
        {!done && <Button onClick={markDone}>Mark topic done</Button>}
        {done && <Chip tone="ok">Done</Chip>}
        <Button variant="ghost" onClick={regen} disabled={busy}>{busy ? "Regenerating…" : "Regenerate"}</Button>
      </div>
      {err && <p className="mt-2 text-sm text-bad" role="alert">{err}</p>}
    </div>
  );
}
