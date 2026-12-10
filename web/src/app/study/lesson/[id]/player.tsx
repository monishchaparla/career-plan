"use client";
// Interactive parts of the lesson player: Claude animation steps and the recall quiz.
import { useEffect, useState } from "react";
import { Button, Card } from "@/components/ui";
import { setState, today, type Lesson } from "@/lib/store";

export function Animation({ steps }: { steps: Lesson["animation"] }) {
  const [i, setI] = useState(0);
  const [play, setPlay] = useState(false);
  const last = steps.length - 1;
  useEffect(() => {
    if (!play) return;
    const t = setInterval(() => setI((x) => (x >= last ? x : x + 1)), 3500);
    return () => clearInterval(t);
  }, [play, last]);
  const playing = play && i < last;
  if (!steps.length) return <Card><p className="text-sm text-muted">No animation steps in this lesson. Regenerate to get one.</p></Card>;
  const s = steps[Math.min(i, last)];
  return (
    <div>
      <Card>
        <p className="text-[13px] text-muted">Step {i + 1} of {steps.length}</p>
        <h3 className="text-lg font-semibold">{s.title}</h3>
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {s.boxes.map((b, k) => (
            <div key={k} className={`rounded-xl border p-3 text-center transition-all duration-500 motion-reduce:transition-none ${b.hot ? "scale-[1.03] border-accent bg-accent-soft text-accent-fg motion-reduce:scale-100" : "border-line bg-soft text-fg"}`}>
              <p className="text-[13px] opacity-80">{b.label}</p>
              <p className="break-words font-mono text-base font-semibold">{b.value}</p>
            </div>
          ))}
        </div>
        <p className="mt-3 text-[15px]" aria-live="polite">{s.text}</p>
        {s.math && <p className="mt-2 overflow-x-auto rounded-xl bg-soft p-3 font-mono text-sm">{s.math}</p>}
      </Card>
      <div className="mt-3 flex items-center justify-center gap-1" aria-hidden="true">
        {steps.map((_, k) => <span key={k} className={`h-2 rounded-full transition-all motion-reduce:transition-none ${k === i ? "w-6 bg-accent" : "w-2 bg-line"}`} />)}
      </div>
      <div className="mt-3 grid grid-cols-4 gap-2">
        <Button onClick={() => { setPlay(false); setI((x) => Math.max(0, x - 1)); }} disabled={i === 0}>Back</Button>
        <Button onClick={() => { setPlay(false); setI((x) => Math.min(last, x + 1)); }} disabled={i === last}>Next</Button>
        <Button onClick={() => { if (i >= last) setI(0); setPlay(!playing); }}>{playing ? "Pause" : "Play"}</Button>
        <Button variant="ghost" onClick={() => { setPlay(false); setI(0); }}>Restart</Button>
      </div>
    </div>
  );
}

export function Quiz({ id, subject, quiz, done, onDone }: { id: string; subject: string; quiz: Lesson["quiz"]; done: boolean; onDone: () => void }) {
  const [q, setQ] = useState(0);
  const [pick, setPick] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [round, setRound] = useState(0);
  if (!quiz.length) return <Card><p className="text-sm text-muted">No questions in this lesson.</p></Card>;

  if (q >= quiz.length) {
    return (
      <Card className="text-center">
        <p className="text-sm text-muted">Score</p>
        <p className="text-3xl font-semibold">{score} / {quiz.length}</p>
        <p className="mt-1 text-sm text-muted">Missed questions are now in your review queue.</p>
        <div className="mt-3 flex flex-col gap-2">
          <Button variant="primary" onClick={onDone} disabled={done}>{done ? "Topic done" : "Mark topic done"}</Button>
          <Button onClick={() => { setQ(0); setPick(null); setScore(0); setRound((r) => r + 1); }}>Try again</Button>
        </div>
      </Card>
    );
  }
  const cur = quiz[q];
  const answer = (k: number) => {
    if (pick !== null) return;
    setPick(k);
    if (k === cur.answer) setScore((x) => x + 1);
    else {
      const cid = `${id}#q${q}`;
      setState((d) => {
        if (!d.review.some((c) => c.id === cid)) d.review.push({ id: cid, front: cur.q, back: `${cur.options[cur.answer]}. ${cur.why}`, subject, due: today(), interval: 0, ease: 2.5 });
      });
    }
  };
  return (
    <Card key={round}>
      <p className="text-[13px] text-muted">Question {q + 1} of {quiz.length}</p>
      <h3 className="mt-1 text-lg font-semibold">{cur.q}</h3>
      <div className="mt-3 flex flex-col gap-2" role="group" aria-label="Answers">
        {cur.options.map((o, k) => {
          const state = pick === null ? "border-line bg-card" : k === cur.answer ? "border-ok bg-ok-soft text-ok" : k === pick ? "border-bad bg-bad-soft text-bad" : "border-line bg-card opacity-70";
          return <button key={k} type="button" onClick={() => answer(k)} aria-pressed={pick === k} disabled={pick !== null} className={`min-h-11 rounded-xl border px-4 py-2 text-left text-[15px] ${state}`}>{o}</button>;
        })}
      </div>
      {pick !== null && (
        <div className="mt-3" aria-live="polite">
          <p className={`font-medium ${pick === cur.answer ? "text-ok" : "text-bad"}`}>{pick === cur.answer ? "Correct" : "Not quite"}</p>
          <p className="mt-1 text-sm">{cur.why}</p>
          <Button variant="primary" className="mt-3 w-full" onClick={() => { setQ(q + 1); setPick(null); }}>{q + 1 === quiz.length ? "See score" : "Next question"}</Button>
        </div>
      )}
    </Card>
  );
}
