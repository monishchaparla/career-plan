// Pure planning logic. No DOM, no storage: unit-tested in tests/logic.test.mjs.

export const toMin = (hhmm) => { const [h, m] = String(hhmm).split(':').map(Number); return (h || 0) * 60 + (m || 0); };
export const toHHMM = (min) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const weekday = (dateStr) => DAYS[new Date(dateStr + 'T00:00:00').getDay()];
const dayDiff = (a, b) => Math.round((new Date(b + 'T00:00:00') - new Date(a + 'T00:00:00')) / 86400000);
const round50 = (x) => Math.round(x / 50) * 50;

// Mifflin-St Jeor (male), activity factor, goal delta. Protein 1.8 g/kg.
export function targets(p) {
  const bmr = 10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age + 5;
  const delta = { bulk: 250, cut: -400, recomp: 0 }[p.goal] ?? 0;
  const kcal = round50(bmr * (p.activity || 1.45) + delta + (p.kcalAdjust || 0));
  const protein = Math.round(1.8 * p.weightKg);
  const fat = Math.round((kcal * 0.25) / 9);
  const carbs = Math.round((kcal - protein * 4 - fat * 9) / 4);
  return { kcal, protein, fat, carbs };
}

export function examMode(dateStr, exams = [], leadDays = 14) {
  const next = exams.filter((e) => e.date >= dateStr).sort((a, b) => a.date.localeCompare(b.date))[0];
  if (!next) return { on: false, exam: null, daysLeft: null };
  const daysLeft = dayDiff(dateStr, next.date);
  return { on: daysLeft <= leadDays, exam: next, daysLeft };
}

// Builds the full day from wake to sleep. Fixed blocks by priority (class > meal > gym > review),
// lower priority trimmed around higher; gaps inside the plan window become study blocks.
export function buildDay(settings, dateStr) {
  const d = settings.day;
  const wd = weekday(dateStr);
  const wake = toMin(d.wake);
  let sleep = toMin(d.sleep);
  if (sleep <= wake) sleep = 24 * 60 - 1; // bad input: never produce negative durations
  const planStart = Math.max(wake, toMin(d.planStart));
  const planEnd = Math.min(sleep, toMin(d.planEnd));

  const fixed = [];
  for (const c of settings.classes?.[wd] || []) {
    fixed.push({ s: toMin(c.start), e: toMin(c.end), kind: 'class', prio: 0,
      title: c.lab ? `${c.subj} (lab)` : c.self ? c.subj : `Class: ${c.subj}`,
      detail: c.lab ? 'Do the lab experiment; note results.' : c.self ? 'Self-study / library: deep work block.' : `In class: study ${c.subj} unit from Plan tab.` });
  }
  if ((d.gymDays || []).includes(wd)) fixed.push({ s: toMin(d.gymStart), e: toMin(d.gymStart) + Number(d.gymMin), kind: 'gym', prio: 1, title: 'Gym', detail: 'Session from Gym tab.' });
  // meals shift after gym/class if they collide (gym keeps its full length)
  for (const m of d.meals || []) fixed.push({ s: toMin(m.at), e: toMin(m.at) + Number(m.min), kind: 'meal', prio: 2, title: m.name, detail: m.detail || '', shift: true });
  fixed.push({ s: planEnd - 10, e: planEnd, kind: 'review', prio: 3, title: 'Log day + export', detail: 'Tick blocks, log food/weight, export JSON.' });

  // Resolve overlaps: place by priority, trim later ones around placed ones.
  const placed = [];
  for (const b of fixed.sort((a, b) => a.prio - b.prio)) {
    if (b.shift) { // move a meal past any block it starts inside, keep its duration
      const len = b.e - b.s; let moved = true;
      while (moved) { moved = false; for (const p of placed) if (b.s < p.e && b.s + len > p.s && b.s >= p.s) { b.s = p.e; moved = true; } }
      b.e = b.s + len;
    }
    let segs = [{ s: Math.max(b.s, wake), e: Math.min(b.e, sleep) }];
    for (const p of placed) {
      segs = segs.flatMap((g) => (g.e <= p.s || g.s >= p.e) ? [g] : [{ s: g.s, e: p.s }, { s: p.e, e: g.e }]);
    }
    const best = segs.filter((g) => g.e - g.s >= 5).sort((x, y) => (y.e - y.s) - (x.e - x.s))[0];
    if (best) placed.push({ ...b, s: best.s, e: best.e });
  }
  placed.sort((a, b) => a.s - b.s);

  const ex = examMode(dateStr, settings.exams, settings.examLead);
  const fillers = ex.on ? [`Exam: ${ex.exam.subj}`, 'DSA (light)'] : (d.fillers?.length ? d.fillers : ['Study']);
  let fi = 0;
  const out = [];
  const gap = (s, e) => {
    if (e - s <= 0) return;
    if (e <= planStart || s >= planEnd) {
      out.push({ s, e, kind: 'free', title: s < planStart ? 'Morning routine' : 'Free time', detail: s < planStart ? 'Water, AM skin, cook breakfast, light revision.' : 'Wind down. PM skin. Lights out on time.' });
      return;
    }
    if (s < planStart) { gap(s, planStart); s = planStart; }
    if (e > planEnd) { gap(planEnd, e); e = planEnd; }
    if (e - s < 15) { out.push({ s, e, kind: 'buffer', title: 'Buffer', detail: 'Walk, water, reset.' }); return; }
    while (e - s > 90) { // split long gaps: 75 min work + 10 min break
      out.push({ s, e: s + 75, kind: 'study', title: fillers[fi++ % fillers.length], detail: '' });
      out.push({ s: s + 75, e: s + 85, kind: 'buffer', title: 'Break', detail: 'Stand, stretch, water.' });
      s += 85;
    }
    out.push({ s, e, kind: 'study', title: fillers[fi++ % fillers.length], detail: '' });
  };
  let cur = wake;
  for (const b of placed) { gap(cur, b.s); out.push(b); cur = b.e; }
  gap(cur, sleep);

  return out.filter((b) => b.e > b.s).map(({ s, e, prio, ...rest }) => ({ id: `${toHHMM(s)}-${rest.kind}`, start: toHHMM(s), end: toHHMM(e), ...rest }));
}

// Greedy by protein per rupee until weekly protein target or budget is hit.
export function groceryList(items, budget, proteinPerDay) {
  const need = proteinPerDay * 7;
  const sorted = [...items].filter((i) => i.price > 0).sort((a, b) => b.protein / b.price - a.protein / a.price);
  const list = []; let cost = 0; let protein = 0;
  for (const it of sorted) {
    let units = 0;
    while (units < (it.max ?? 1) && cost + it.price <= budget && protein < need) { units++; cost += it.price; protein += it.protein; }
    if (units) list.push({ name: it.name, units, cost: units * it.price, protein: units * it.protein });
  }
  const perDay = Math.round(protein / 7);
  return { list, cost, proteinPerDay: perDay, shortfall: Math.max(0, proteinPerDay - perDay) };
}

// history: [{kg, hit}] oldest first. +step after a full session, -10% after 3 straight misses.
export function nextLoad(history, start, step) {
  if (!history?.length) return start;
  const last = history.at(-1);
  if (last.hit) return last.kg + step;
  let misses = 0;
  for (let i = history.length - 1; i >= 0 && !history[i].hit; i--) misses++;
  return misses >= 3 ? Math.round(last.kg * 0.9 * 2) / 2 : last.kg;
}

// weights: [{date, kg}] ; looks at last 14 days. Returns kcal change.
export function adjustKcal(weights, goal) {
  if (!weights || weights.length < 2) return 0;
  const sorted = [...weights].sort((a, b) => a.date.localeCompare(b.date));
  const last = sorted.at(-1);
  const recent = sorted.filter((w) => dayDiff(w.date, last.date) <= 14);
  const first = recent[0];
  const days = dayDiff(first.date, last.date);
  if (days < 7) return 0;
  const rate = ((last.kg - first.kg) / days) * 7; // kg per week
  if (goal === 'bulk') return rate < 0.1 ? 150 : rate > 0.5 ? -150 : 0;
  if (goal === 'cut') return rate > -0.2 ? -150 : rate < -0.9 ? 150 : 0;
  return rate > 0.3 ? -150 : rate < -0.3 ? 150 : 0;
}
