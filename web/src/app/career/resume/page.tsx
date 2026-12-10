"use client";
import { useMemo, useState } from "react";
import { useStore, setState, today } from "@/lib/store";
import { Card, PageHeader, Section, Button, Chip, Field, inputCls } from "@/components/ui";

type Proj = { name: string; stack: string; impact: string };
const blank = { name: "", contact: "", education: "[College, B.Tech CSE, CGPA [CGPA], 2028]", skills: "C++, Python, DSA, SQL, Git", achievements: "" };

function build(f: typeof blank, projects: Proj[]) {
  const ps = projects.filter((p) => p.name.trim()).map((p) => `- **${p.name}** (${p.stack || "[stack]"}): ${p.impact || "[one line impact with a number]"}`);
  const ach = f.achievements.split("\n").map((a) => a.trim()).filter(Boolean).map((a) => `- ${a}`);
  return [`# ${f.name || "[Your Name]"}`, f.contact || "[email | phone | GitHub | LinkedIn]", "", "## Education", f.education, "",
    "## Projects", ...(ps.length ? ps : ["- [Project]"]), "", "## Skills", f.skills, "", "## Achievements", ...(ach.length ? ach : ["- [Achievement]"])].join("\n");
}

function Doc({ text }: { text: string }) {
  return (
    <div className="text-[13px] leading-snug">
      {text.split("\n").map((l, i) =>
        l.startsWith("# ") ? <h1 key={i} className="text-xl font-bold">{l.slice(2)}</h1>
          : l.startsWith("## ") ? <h2 key={i} className="mt-3 border-b border-line text-sm font-bold uppercase">{l.slice(3)}</h2>
            : l.startsWith("- ") ? <p key={i} className="ml-4 list-item">{l.slice(2).replace(/\*\*/g, "")}</p>
              : <p key={i}>{l.replace(/\*\*/g, "") || " "}</p>)}
    </div>
  );
}

export default function ResumePage() {
  const resumes = useStore((s) => s.resumes);
  const [sel, setSel] = useState<number | null>(null);
  const [name, setName] = useState("Resume v1");
  const [text, setText] = useState("");
  const [f, setF] = useState(blank);
  const [projects, setProjects] = useState<Proj[]>([{ name: "", stack: "", impact: "" }]);
  const [msg, setMsg] = useState("");

  const checks = useMemo(() => {
    const low = text.toLowerCase();
    const proj = low.split(/##\s*projects/)[1]?.split(/\n##\s/)[0] ?? "";
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    return [
      ["Numbers in projects", /\d/.test(proj)],
      ["CGPA present", /cgpa|gpa/.test(low)],
      ["Standard headings (Education, Projects, Skills)", ["education", "projects", "skills"].every((h) => new RegExp(`^#+\\s*${h}`, "m").test(low))],
      [`Length <= 700 words (${words})`, words > 0 && words <= 700],
      ["No leftover [placeholders]", words > 0 && !/\[[^\]]+\]/.test(text)],
    ] as [string, boolean][];
  }, [text]);

  const load = (i: number) => { setSel(i); setName(resumes[i].name); setText(resumes[i].text); };
  const save = () => {
    if (!name.trim() || !text.trim()) return setMsg("Name and text are required.");
    setState((d) => {
      const r = { name: name.trim(), text, date: today() };
      if (sel != null && d.resumes[sel]) d.resumes[sel] = r; else { d.resumes.push(r); setSel(d.resumes.length - 1); }
    });
    setMsg("Saved.");
  };
  const del = (i: number) => {
    if (!confirm(`Delete "${resumes[i].name}"?`)) return;
    setState((d) => { d.resumes.splice(i, 1); });
    setSel(null); setText("");
  };
  const copy = async () => { try { await navigator.clipboard.writeText(text); setMsg("Copied."); } catch { setMsg("Copy blocked by browser."); } };
  const upd = (k: keyof typeof blank) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });
  const setProj = (i: number, k: keyof Proj, v: string) => setProjects(projects.map((p, j) => (j === i ? { ...p, [k]: v } : p)));

  return (
    <div>
      <style>{`@media print{body *{visibility:hidden}#resume-print,#resume-print *{visibility:visible}#resume-print{position:absolute;left:0;top:0;width:100%;color:black;background:white;padding:16mm}}`}</style>
      <div className="print:hidden">
        <PageHeader title="Resume" sub="Vault, builder, ATS check" back={{ href: "/career", label: "Career" }}
          right={<Button variant="primary" onClick={() => window.print()} disabled={!text.trim()}>Print / PDF</Button>} />

        <div className="md:grid md:grid-cols-2 md:gap-6">
          <div>
            <Section title="Vault" action={<Button variant="ghost" onClick={() => { setSel(null); setName("Resume v" + (resumes.length + 1)); setText(""); }}>New</Button>}>
              <div className="flex flex-col gap-2">
                {resumes.length === 0 && <p className="text-sm text-muted">Nothing saved yet.</p>}
                {resumes.map((r, i) => (
                  <Card key={i} className="flex items-center justify-between gap-2 p-3">
                    <button type="button" onClick={() => load(i)} className="min-h-11 min-w-0 flex-1 text-left">
                      <span className="block truncate font-medium">{r.name}</span><span className="text-xs text-muted">{r.date}</span>
                    </button>
                    {sel === i && <Chip tone="accent">editing</Chip>}
                    <Button variant="ghost" onClick={() => del(i)}>Delete</Button>
                  </Card>
                ))}
              </div>
            </Section>
            <Section title="Editor (markdown)">
              <div className="flex flex-col gap-3">
                <Field label="Name"><input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} /></Field>
                <textarea aria-label="Resume text" className={`${inputCls} min-h-64 py-2 font-mono text-[13px]`} value={text} onChange={(e) => setText(e.target.value)} />
                <div className="flex gap-2"><Button variant="primary" onClick={save}>Save</Button><Button onClick={copy} disabled={!text}>Copy</Button></div>
                {msg && <p role="status" className="text-sm text-muted">{msg}</p>}
              </div>
            </Section>
            <Section title="ATS checklist">
              <Card><ul className="flex flex-col gap-1.5 text-sm">
                {checks.map(([l, ok]) => <li key={l} className={ok ? "text-ok" : "text-warn"}>{ok ? "Pass" : "Fix"}: {l}</li>)}
              </ul></Card>
            </Section>
          </div>

          <Section title="Builder">
            <div className="flex flex-col gap-3">
              <Field label="Full name"><input className={inputCls} value={f.name} onChange={upd("name")} /></Field>
              <Field label="Contact line"><input className={inputCls} placeholder="email | phone | GitHub | LinkedIn" value={f.contact} onChange={upd("contact")} /></Field>
              <Field label="Education"><input className={inputCls} value={f.education} onChange={upd("education")} /></Field>
              {projects.map((p, i) => (
                <Card key={i} className="flex flex-col gap-2 p-3">
                  <input aria-label="Project name" placeholder="Project name" className={inputCls} value={p.name} onChange={(e) => setProj(i, "name", e.target.value)} />
                  <input aria-label="Stack" placeholder="Stack" className={inputCls} value={p.stack} onChange={(e) => setProj(i, "stack", e.target.value)} />
                  <input aria-label="Impact" placeholder="One-line impact with a number" className={inputCls} value={p.impact} onChange={(e) => setProj(i, "impact", e.target.value)} />
                </Card>
              ))}
              <Button onClick={() => setProjects([...projects, { name: "", stack: "", impact: "" }])}>Add project</Button>
              <Field label="Skills"><input className={inputCls} value={f.skills} onChange={upd("skills")} /></Field>
              <Field label="Achievements (one per line)"><textarea className={`${inputCls} min-h-20 py-2`} value={f.achievements} onChange={upd("achievements")} /></Field>
              <Button onClick={() => { setSel(null); setName(f.name ? `${f.name} resume` : "New resume"); setText(build(f, projects)); setMsg("Built into the editor. Save to keep it."); }}>Build into editor</Button>
            </div>
          </Section>
        </div>
      </div>
      <div id="resume-print" className="hidden print:block"><Doc text={text} /></div>
    </div>
  );
}
