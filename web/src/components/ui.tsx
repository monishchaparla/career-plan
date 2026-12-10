// Shared UI primitives. Every page uses these so the look stays one system.
import Link from "next/link";

export function Card({ children, className = "", ...rest }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={`rounded-2xl border border-line bg-card p-4 ${className}`} {...rest}>{children}</div>;
}

export function PageHeader({ title, sub, back, right }: { title: string; sub?: string; back?: { href: string; label: string }; right?: React.ReactNode }) {
  return (
    <header className="mb-4">
      {back && <Link href={back.href} className="text-sm text-muted">‹ {back.label}</Link>}
      <div className="mt-1 flex items-end justify-between gap-3">
        <div className="min-w-0"><h1 className="text-2xl font-semibold tracking-tight">{title}</h1>{sub && <p className="text-sm text-muted">{sub}</p>}</div>
        {right}
      </div>
    </header>
  );
}

export function Section({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="mt-6">
      <div className="mb-2 flex items-baseline justify-between"><h2 className="text-[13px] font-medium text-muted">{title}</h2>{action}</div>
      {children}
    </section>
  );
}

type BtnProps = React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "ghost" };
export function Button({ variant = "secondary", className = "", ...rest }: BtnProps) {
  const v = variant === "primary" ? "bg-inv text-inv-fg border-inv" : variant === "ghost" ? "border-transparent text-muted" : "bg-card text-fg border-line";
  return <button className={`min-h-11 rounded-xl border px-4 text-[15px] font-medium disabled:opacity-50 ${v} ${className}`} {...rest} />;
}

export function LinkButton({ href, variant = "secondary", className = "", children, external }: { href: string; variant?: "primary" | "secondary"; className?: string; children: React.ReactNode; external?: boolean }) {
  const v = variant === "primary" ? "bg-inv text-inv-fg border-inv" : "bg-card text-fg border-line";
  const cls = `inline-flex min-h-11 items-center justify-center rounded-xl border px-4 text-[15px] font-medium ${v} ${className}`;
  return external ? <a href={href} target="_blank" rel="noopener noreferrer" className={cls}>{children}</a> : <Link href={href} className={cls}>{children}</Link>;
}

export function Chip({ children, on, onClick, tone }: { children: React.ReactNode; on?: boolean; onClick?: () => void; tone?: "ok" | "warn" | "bad" | "accent" | "fit" }) {
  const toneCls = tone ? { ok: "bg-ok-soft text-ok", warn: "bg-warn-soft text-warn", bad: "bg-bad-soft text-bad", accent: "bg-accent-soft text-accent-fg", fit: "bg-fit-soft text-fit" }[tone] + " border-transparent" : on ? "bg-inv text-inv-fg border-inv" : "bg-card text-fg border-line";
  const cls = `inline-flex items-center rounded-full border px-3 py-1.5 text-[13px] whitespace-nowrap ${toneCls}`;
  return onClick ? <button type="button" onClick={onClick} aria-pressed={on} className={cls}>{children}</button> : <span className={cls}>{children}</span>;
}

export function Bar({ value, max, className = "" }: { value: number; max: number; className?: string }) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return <div className={`h-1.5 overflow-hidden rounded-full bg-soft ${className}`} role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}><div className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} /></div>;
}

export function Empty({ title, body, action }: { title: string; body: string; action?: React.ReactNode }) {
  return <Card className="text-center"><p className="font-medium">{title}</p><p className="mt-1 text-sm text-muted">{body}</p>{action && <div className="mt-3">{action}</div>}</Card>;
}

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="flex flex-col gap-1 text-[13px] text-muted">{label}{children}</label>;
}
export const inputCls = "min-h-11 rounded-xl border border-line bg-card px-3 text-[15px] text-fg";

// YouTube embed (privacy mode). Only shows when we have a real video id.
export function YouTube({ id, start, end, title }: { id: string; start?: number; end?: number; title: string }) {
  const q = new URLSearchParams({ rel: "0", ...(start ? { start: String(start) } : {}), ...(end ? { end: String(end) } : {}) });
  return (
    <div className="aspect-video w-full overflow-hidden rounded-2xl bg-black">
      <iframe className="h-full w-full" src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?${q}`} title={title}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen loading="lazy" />
    </div>
  );
}
