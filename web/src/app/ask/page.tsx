"use client";
import { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Button, Chip, PageHeader } from "@/components/ui";
import { getState, setState, useStore, type ChatMsg } from "@/lib/store";
import { streamPost } from "@/lib/api";

const SUGGEST = ["Explain RSA simply", "Give me a hint for two-sum", "Plan my revision for CNS"];

// Tiny safe markdown: fenced code, "- " lists, paragraphs, **bold**, `code`. Builds elements, never raw HTML.
function inline(text: string, key: string) {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((p, i) =>
    p.startsWith("**") && p.endsWith("**") && p.length > 4 ? <strong key={`${key}${i}`}>{p.slice(2, -2)}</strong>
    : p.startsWith("`") && p.endsWith("`") && p.length > 2 ? <code key={`${key}${i}`} className="rounded bg-soft px-1 py-0.5 font-mono text-[0.9em]">{p.slice(1, -1)}</code>
    : p);
}
function Markdown({ text }: { text: string }) {
  const out: React.ReactNode[] = [];
  const lines = text.split("\n");
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    if (l.trimStart().startsWith("```")) {
      const code: string[] = []; i++;
      while (i < lines.length && !lines[i].trimStart().startsWith("```")) code.push(lines[i++]);
      out.push(<pre key={i} className="my-2 overflow-x-auto rounded-xl bg-soft p-3 font-mono text-[13px]"><code>{code.join("\n")}</code></pre>);
    } else if (/^\s*[-*] /.test(l)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*] /.test(lines[i])) items.push(lines[i++].replace(/^\s*[-*] /, ""));
      i--;
      out.push(<ul key={i} className="my-2 list-disc space-y-1 pl-5">{items.map((it, j) => <li key={j}>{inline(it, `${i}-${j}`)}</li>)}</ul>);
    } else if (l.trim()) out.push(<p key={i} className="my-1.5">{inline(l, String(i))}</p>);
  }
  return <>{out}</>;
}

function Chat() {
  const chat = useStore((s) => s.chat);
  const params = useSearchParams();
  const [context, setContext] = useState(params.get("context") ?? "");
  const [input, setInput] = useState("");
  const [stream, setStream] = useState<string | null>(null);
  const [error, setError] = useState("");
  const abort = useRef<AbortController | null>(null);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [chat, stream]);
  useEffect(() => () => abort.current?.abort(), []);

  const run = async () => {
    const messages = getState().chat.map(({ role, content }) => ({ role, content }));
    const ac = new AbortController(); abort.current = ac;
    setError(""); setStream("");
    let last = "";
    try {
      last = await streamPost("/api/ask", { messages, context }, setStream, ac.signal);
    } catch (e) {
      if (!ac.signal.aborted) setError(e instanceof Error ? e.message : "Request failed");
    }
    // on stop, keep what streamed so far
    setStream((cur) => { const txt = last || cur || ""; if (txt) setState((d) => { d.chat.push({ role: "assistant", content: txt }); }); return null; });
    abort.current = null;
  };

  const send = (text: string) => {
    const t = text.trim();
    if (!t || stream !== null) return;
    setInput("");
    setState((d) => { d.chat.push({ role: "user", content: t, ...(context ? { context } : {}) } as ChatMsg); });
    run();
  };
  const busy = stream !== null;

  return (
    <div className="flex min-h-[calc(100dvh-7rem)] flex-col md:min-h-[calc(100dvh-5rem)]">
      <PageHeader title="Ask Claude" sub="Your tutor, with your plan in mind." right={chat.length > 0 && !busy ? <Button onClick={() => { if (confirm("Clear this chat?")) { setState((d) => { d.chat = []; }); setError(""); } }}>Clear</Button> : undefined} />
      <div className="flex-1 space-y-3" aria-live="polite">
        {chat.length === 0 && !busy && (
          <div className="rounded-2xl border border-line bg-card p-4">
            <p className="font-medium">What do you want to understand?</p>
            <div className="mt-3 flex flex-wrap gap-2">{SUGGEST.map((s) => <Chip key={s} onClick={() => send(s)}>{s}</Chip>)}</div>
          </div>
        )}
        {chat.map((m, i) => (
          <div key={i} className={m.role === "user" ? "flex justify-end" : ""}>
            <div className={`max-w-[92%] rounded-2xl px-4 py-2.5 text-[15px] ${m.role === "user" ? "bg-inv text-inv-fg" : "border border-line bg-card"}`}>
              {m.role === "user" ? <p className="whitespace-pre-wrap">{m.content}</p> : <Markdown text={m.content} />}
            </div>
          </div>
        ))}
        {busy && <div className="max-w-[92%] rounded-2xl border border-line bg-card px-4 py-2.5 text-[15px]">{stream ? <Markdown text={stream} /> : <span className="text-muted">Thinking...</span>}</div>}
        {error && (
          <div role="alert" className="flex items-center justify-between gap-3 rounded-2xl bg-bad-soft p-3 text-sm text-bad">
            <span>{error}</span><Button onClick={run} className="shrink-0">Retry</Button>
          </div>
        )}
        <div ref={end} />
      </div>

      <div className="sticky bottom-20 mt-3 bg-bg pb-2 pt-2 md:bottom-0">
        {context && (
          <div className="mb-2"><span className="inline-flex max-w-full items-center gap-2 rounded-full bg-accent-soft py-1 pl-3 pr-1 text-[13px] text-accent-fg">
            <span className="truncate">Context: {context}</span>
            <button type="button" aria-label="Remove context" onClick={() => setContext("")} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full">×</button>
          </span></div>
        )}
        <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="flex items-end gap-2">
          <textarea value={input} onChange={(e) => setInput(e.target.value)} rows={1} aria-label="Message" placeholder="Ask anything..."
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(input); } }}
            className="max-h-40 min-h-11 flex-1 resize-none rounded-xl border border-line bg-card px-3 py-2.5 text-[15px] text-fg" />
          {busy ? <Button type="button" onClick={() => abort.current?.abort()}>Stop</Button> : <Button type="submit" variant="primary" disabled={!input.trim()}>Send</Button>}
        </form>
      </div>
    </div>
  );
}

export default function AskPage() { return <Suspense><Chat /></Suspense>; }
