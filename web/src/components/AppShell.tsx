"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";

const NAV = [
  { href: "/", label: "Home", icon: "M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" },
  { href: "/fitness", label: "Fitness", icon: "M20.8 8.6a5 5 0 0 0-8.8-3.2 5 5 0 0 0-8.8 3.2c0 5.4 8.8 11 8.8 11s8.8-5.6 8.8-11zM3.5 12h4l2-3 3 6 2-3h6" },
  { href: "/ask", label: "Ask", icon: "M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" },
  { href: "/study", label: "Study", icon: "M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 19V5" },
  { href: "/career", label: "Career", icon: "M3 9a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" },
];

export function Icon({ d, size = 22 }: { d: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {d.split("M").filter(Boolean).map((p, i) => <path key={i} d={"M" + p} />)}
    </svg>
  );
}

const noSubscribe = () => () => {};
const themeSubs = new Set<() => void>();
const subscribeTheme = (f: () => void) => { themeSubs.add(f); return () => themeSubs.delete(f); };

export function ThemeToggle() {
  const theme = useSyncExternalStore(subscribeTheme, () => (document.documentElement.dataset.theme === "dark" ? "dark" : "light"), () => null);
  const flip = () => {
    const next = theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    localStorage.setItem("theme", next);
    themeSubs.forEach((f) => f());
  };
  return (
    <button onClick={flip} aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
      className="h-10 w-10 rounded-xl border border-line bg-card flex items-center justify-center text-fg">
      {theme === "dark"
        ? <Icon size={18} d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0z" />
        : <Icon size={18} d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />}
    </button>
  );
}

export default function AppShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const active = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));
  const demo = useSyncExternalStore(noSubscribe, () => /(?:^|; )demo=1/.test(document.cookie), () => false);
  if (path.startsWith("/focus") || path === "/login") return <>{children}</>;
  return (
    <div className="min-h-dvh md:flex">
      <aside className="hidden md:flex md:w-60 md:flex-none md:flex-col md:gap-1 md:border-r md:border-line md:p-4 md:sticky md:top-0 md:h-dvh">
        <div className="flex items-center justify-between px-3 pb-4">
          <Link href="/" className="flex items-center gap-2 font-semibold">
            <span className="h-7 w-7 rounded-lg bg-inv text-inv-fg flex items-center justify-center text-sm">✓</span>Tracker
          </Link>
          <ThemeToggle />
        </div>
        {NAV.map((n) => (
          <Link key={n.href} href={n.href} aria-current={active(n.href) ? "page" : undefined}
            className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] ${active(n.href) ? "bg-soft font-semibold text-fg" : "text-muted hover:bg-soft"}`}>
            <Icon d={n.icon} size={20} />{n.label === "Ask" ? "Ask AI" : n.label}
          </Link>
        ))}
        <div className="flex-1" />
        <Link href="/settings" className={`rounded-xl px-3 py-2.5 text-[15px] ${active("/settings") ? "bg-soft font-semibold" : "text-muted hover:bg-soft"}`}>Settings</Link>
      </aside>
      <main className="flex-1 min-w-0 pb-24 md:pb-8">
        {demo && (
          <p role="status" className="border-b border-line bg-soft px-4 py-2 text-center text-sm text-muted">
            Public demo: everything works except the AI features. Your data stays in this browser. <Link href="/login" className="underline">Owner sign-in</Link>
          </p>
        )}
        <div className="mx-auto w-full max-w-5xl px-4 pt-4 md:px-8 md:pt-6">{children}</div>
      </main>
      <nav aria-label="Main" className="md:hidden fixed inset-x-0 bottom-0 z-20 flex items-center border-t border-line bg-card px-2 pb-[env(safe-area-inset-bottom)] h-20">
        {NAV.map((n) => n.href === "/ask" ? (
          <Link key={n.href} href={n.href} aria-label="Ask AI" aria-current={active(n.href) ? "page" : undefined}
            className="mx-1 h-14 w-14 rounded-2xl bg-inv text-inv-fg flex items-center justify-center"><Icon d={n.icon} size={24} /></Link>
        ) : (
          <Link key={n.href} href={n.href} aria-current={active(n.href) ? "page" : undefined}
            className={`flex flex-1 flex-col items-center gap-1 text-xs ${active(n.href) ? "font-semibold text-fg" : "font-medium text-muted"}`}>
            <span className={`flex h-7 w-12 items-center justify-center rounded-full ${active(n.href) ? "bg-soft" : ""}`}><Icon d={n.icon} /></span>{n.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
