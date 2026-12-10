// Small SM-2 style scheduler. interval in days; 0 = new / lapsed (stays due today).
export type Rating = "again" | "hard" | "good" | "easy";
export type Sched = { interval: number; ease: number; days: number };

const clamp = (e: number) => Math.min(3, Math.max(1.3, Math.round(e * 100) / 100));

export function schedule(interval: number, ease: number, r: Rating): Sched {
  if (r === "again") return { interval: 0, ease: clamp(ease - 0.2), days: 0 };
  let next: number;
  if (r === "hard") next = Math.max(1, interval * 1.2);
  else if (r === "good") next = interval ? interval * ease : 1;
  else next = interval ? interval * ease * 1.3 : 4;
  const n = Math.max(1, Math.round(next));
  return { interval: n, ease: clamp(r === "hard" ? ease - 0.15 : r === "easy" ? ease + 0.15 : ease), days: n };
}

export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00`);
  d.setDate(d.getDate() + days);
  return d.toLocaleDateString("en-CA");
}

// Interleave cards by subject: round-robin across subjects, oldest due first within each.
export function interleave<T extends { subject: string; due: string }>(cards: T[]): T[] {
  const by = new Map<string, T[]>();
  [...cards].sort((a, b) => a.due.localeCompare(b.due)).forEach((c) => by.set(c.subject, [...(by.get(c.subject) ?? []), c]));
  const lists = [...by.values()];
  const out: T[] = [];
  for (let i = 0; lists.some((l) => l.length > i); i++) for (const l of lists) if (l[i]) out.push(l[i]);
  return out;
}

// Self-check: run with `node --experimental-strip-types src/app/study/review/srs.test.ts`.
export function selfCheck(): void {
  const eq = (a: unknown, b: unknown, m: string) => { if (a !== b) throw new Error(`${m}: got ${a}, want ${b}`); };
  eq(schedule(0, 2.5, "again").days, 0, "again stays due");
  eq(schedule(0, 2.5, "good").interval, 1, "new good = 1");
  eq(schedule(0, 2.5, "easy").interval, 4, "new easy = 4");
  eq(schedule(10, 2.5, "good").interval, 25, "good = interval*ease");
  eq(schedule(10, 2.5, "hard").interval, 12, "hard = x1.2");
  eq(schedule(1, 2.5, "hard").interval, 1, "hard min 1");
  eq(schedule(10, 2.5, "easy").interval, 33, "easy = x ease x1.3");
  eq(schedule(5, 2.5, "again").ease, 2.3, "again -0.2");
  eq(schedule(5, 2.5, "hard").ease, 2.35, "hard -0.15");
  eq(schedule(5, 2.9, "easy").ease, 3, "ease clamp max");
  eq(schedule(5, 1.4, "again").ease, 1.3, "ease clamp min");
  eq(addDays("2026-12-31", 1), "2027-01-01", "addDays rolls year");
  const o = interleave([{ subject: "A", due: "1" }, { subject: "A", due: "2" }, { subject: "B", due: "3" }]).map((c) => c.subject).join("");
  eq(o, "ABA", "interleave");
}
