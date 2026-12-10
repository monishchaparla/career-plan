"use client";
import { useState } from "react";
import { Button, Card, Chip, Field, PageHeader, Section, inputCls } from "@/components/ui";
import { postJson } from "@/lib/api";
import { setState } from "@/lib/store";
import type { Exam, Subject } from "../lib";

type Parsed = { subjects: (Omit<Subject, "units"> & { units: { title: string; topics: string[] }[] })[]; exams: Exam[]; notes?: string };

export default function Upload() {
  const [file, setFile] = useState<File | null>(null);
  const [sem, setSem] = useState("III year II semester");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [res, setRes] = useState<Parsed | null>(null);
  const [applied, setApplied] = useState(false);

  async function read() {
    if (!file) return;
    setBusy(true); setErr(""); setApplied(false);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("semester", sem);
      setRes(await postJson<Parsed>("/api/syllabus", fd));
    } catch (e) { setErr(e instanceof Error ? e.message : "Failed"); }
    setBusy(false);
  }

  function apply() {
    if (!res || !confirm("Replace your current subjects with these? Existing lessons stay saved but may no longer match.")) return;
    setState((d) => {
      d.content.subjects = res.subjects.map((s) => ({ code: s.code, name: s.name, book: s.book, units: s.units.map((u) => ({ title: u.title, topics: u.topics })) })) as unknown as typeof d.content.subjects;
      const st = d.settings as unknown as { exams?: Exam[] };
      const cur = st.exams ?? [];
      for (const e of res.exams.filter((x) => x.date)) {
        const k = cur.findIndex((c) => c.subj === e.subj);
        if (k >= 0) cur[k] = e; else cur.push(e);
      }
      st.exams = cur;
    });
    setApplied(true);
  }

  return (
    <div>
      <PageHeader title="Upload syllabus" sub="PDF or image of the syllabus, timetable or exam calendar" back={{ href: "/study", label: "Study" }} />
      <Card>
        <p className="text-sm text-muted">Claude reads the file and maps every unit into topics. A lesson with animation, video, practice and quiz is then generated per topic from the new map.</p>
        <div className="mt-3 flex flex-col gap-3">
          <Field label="File (PDF, PNG, JPG, WEBP, max 30 MB)"><input type="file" accept="application/pdf,image/*" className={inputCls} onChange={(e) => setFile(e.target.files?.[0] ?? null)} /></Field>
          <Field label="Semester"><input className={inputCls} value={sem} onChange={(e) => setSem(e.target.value)} /></Field>
          <Button variant="primary" onClick={read} disabled={!file || busy}>{busy ? "Reading… (up to a minute)" : "Read with Claude"}</Button>
          {err && <p className="text-sm text-bad" role="alert">{err} <button type="button" className="underline" onClick={read}>Retry</button></p>}
        </div>
      </Card>

      {res && (
        <>
          <Section title={`Found ${res.subjects.length} subjects`}>
            <div className="flex flex-col gap-3 md:grid md:grid-cols-2">
              {res.subjects.map((s) => (
                <Card key={s.code}>
                  <p className="text-[13px] text-muted">{s.code}</p>
                  <p className="font-semibold">{s.name}</p>
                  <p className="text-[13px] text-muted">{s.book}</p>
                  <ol className="mt-2 list-decimal pl-5 text-sm">
                    {s.units.map((u, i) => <li key={i}>{`${u.title} (${u.topics.length} topics)`}</li>)}
                  </ol>
                </Card>
              ))}
            </div>
          </Section>
          <Section title="Exams">
            {res.exams.filter((e) => e.date).length === 0 ? <p className="text-sm text-muted">No exam dates in this file.</p> : (
              <div className="flex flex-wrap gap-2">{res.exams.filter((e) => e.date).map((e, i) => <Chip key={i}>{e.subj}: {e.date}</Chip>)}</div>
            )}
          </Section>
          {res.notes && <p className="mt-3 text-sm text-muted">{res.notes}</p>}
          <div className="mt-4">
            <Button variant="primary" className="w-full" onClick={apply} disabled={applied}>{applied ? "Applied" : "Apply to my plan"}</Button>
            {applied && <p className="mt-2 text-sm text-ok">Subjects updated. Open Semester to start lessons.</p>}
          </div>
        </>
      )}
    </div>
  );
}
