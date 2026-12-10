import { targets, buildDay, examMode, groceryList, nextLoad, adjustKcal, toMin, weekday } from './logic.js';
import { DEFAULT_SETTINGS, SUBJECTS, ROADMAP, DIAGNOSTIC, GYM_SPLIT, RECIPES, MESS, PANTRY, PRODUCTS, SKIN, RESOURCES } from './data.js';

const KEY = 'tracker-v1';
const TABS = ['Today', 'Plan', 'Gym', 'Diet', 'Skin', 'Jobs', 'Settings'];
const CONTENT_KEYS = { subjects: SUBJECTS, roadmap: ROADMAP, diagnostic: DIAGNOSTIC, gym: GYM_SPLIT, recipes: RECIPES, mess: MESS, pantry: PANTRY, products: PRODUCTS, skin: SKIN, resources: RESOURCES };
const STATUSES = ['queued', 'applied', 'interview', 'offer', 'rejected'];

const fresh = () => structuredClone({
  settings: DEFAULT_SETTINGS, content: CONTENT_KEYS,
  logs: {}, progress: {}, jobs: [], resumes: [], lifts: {}, weights: [], diag: {}, appliedUpdates: [],
});
const isObj = (x) => x && typeof x === 'object' && !Array.isArray(x);
const merge = (base, over) => {
  if (!isObj(base) || !isObj(over)) return over === undefined ? base : over;
  const out = { ...base };
  for (const k of Object.keys(over)) out[k] = merge(base[k], over[k]);
  return out;
};

function load() {
  const raw = localStorage.getItem(KEY);
  if (!raw) return fresh();
  try { return merge(fresh(), JSON.parse(raw)); }
  catch { localStorage.setItem(KEY + '-corrupt-' + Date.now(), raw); return fresh(); } // keep bad copy, never lose it
}
let S = load();
const save = () => localStorage.setItem(KEY, JSON.stringify(S));
const ui = { tab: 'Today', date: new Date().toLocaleDateString('en-CA'), msg: '' };
const C = () => S.content;
const log = (d = ui.date) => (S.logs[d] ??= { done: {}, food: [], skin: {}, notes: '' });
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nowMin = () => { const n = new Date(); return n.getHours() * 60 + n.getMinutes(); };
const isToday = () => ui.date === new Date().toLocaleDateString('en-CA');
const addDays = (d, n) => { const x = new Date(d + 'T00:00:00'); x.setDate(x.getDate() + n); return x.toLocaleDateString('en-CA'); };
const T = () => targets(S.settings.profile);
const bar = (v, max) => `<div class="bar"><i style="width:${Math.min(100, max ? (v / max) * 100 : 0)}%"></i></div>`;
const check = (act, key, on, label, extra = '') => `<label class="check"><input type="checkbox" data-act="${act}" data-key="${esc(key)}" ${on ? 'checked' : ''}><span class="grow">${label}${extra}</span></label>`;

// ---------- views ----------
function viewToday() {
  const blocks = buildDay(S.settings, ui.date);
  const L = log();
  const ex = examMode(ui.date, S.settings.exams, S.settings.examLead);
  const t = T();
  const eaten = L.food.reduce((a, f) => ({ kcal: a.kcal + (+f.kcal || 0), protein: a.protein + (+f.protein || 0) }), { kcal: 0, protein: 0 });
  const nm = nowMin();
  const cur = isToday() ? blocks.find((b) => toMin(b.start) <= nm && nm < toMin(b.end)) : null;
  const next = isToday() ? blocks.find((b) => toMin(b.start) > nm) : null;
  const y = S.logs[addDays(ui.date, -1)];
  const missed = y ? buildDay(S.settings, addDays(ui.date, -1)).filter((b) => b.kind === 'study' && !y.done[b.id]).map((b) => b.title) : [];
  const done = blocks.filter((b) => L.done[b.id]).length;

  return `
  <div class="row"><div class="grow"><h1>${weekday(ui.date)}</h1><p>${done}/${blocks.length} blocks done</p></div>
    <input type="date" data-act="date" value="${ui.date}" style="width:auto" aria-label="Date"></div>
  ${ex.on ? `<div class="banner">Exam mode: <b>${esc(ex.exam.subj)}</b> in ${ex.daysLeft} day(s). Study blocks switched to it.</div>` : ''}
  ${missed.length ? `<div class="banner">Carried from yesterday: ${esc([...new Set(missed)].join(', '))}. Do these in your first study block.</div>` : ''}
  ${cur ? `<div class="card now-card"><div class="label">Now · until ${cur.end}</div><div class="big">${esc(cur.title)}</div><p>${esc(cur.detail)}</p>
    ${next ? `<p>Next ${next.start}: ${esc(next.title)}</p>` : ''}</div>` : ''}
  <div class="card">
    <div class="row"><span class="grow">Calories ${eaten.kcal} / ${t.kcal}</span><span class="muted">${Math.max(0, t.kcal - eaten.kcal)} left</span></div>${bar(eaten.kcal, t.kcal)}
    <div class="row" style="margin-top:8px"><span class="grow">Protein ${eaten.protein} / ${t.protein} g</span><span class="muted">${Math.max(0, t.protein - eaten.protein)} g left</span></div>${bar(eaten.protein, t.protein)}
  </div>
  <h2>Schedule</h2>
  <div class="card">${blocks.map((b) => `
    <div class="block k-${b.kind} ${L.done[b.id] ? 'done' : ''} ${cur?.id === b.id ? 'now' : ''}">
      <div class="t">${b.start}–${b.end}</div>
      <div class="grow"><div class="title">${esc(b.title)}</div>${b.detail ? `<div class="detail">${esc(b.detail)}</div>` : ''}</div>
      <input type="checkbox" data-act="block" data-key="${b.id}" ${L.done[b.id] ? 'checked' : ''} aria-label="Done: ${esc(b.title)}">
    </div>`).join('')}</div>
  <h2>Food log</h2>
  <div class="card">
    <div class="row"><select data-id="quickFood" class="grow" aria-label="Quick add food">
      <option value="">Quick add…</option>
      ${C().recipes.map((r, i) => `<option value="r${i}">${esc(r.name)} · ${esc(r.protein)} g · ${esc(r.kcal)} kcal</option>`).join('')}
      ${C().mess.map((m, i) => `<option value="m${i}">${esc(m.name)} · ${esc(m.kcal)} kcal</option>`).join('')}
    </select><button data-act="quickAdd">Add</button></div>
    <div class="row" style="margin-top:8px">
      <input data-id="fName" placeholder="Custom food" class="grow"><input data-id="fKcal" type="number" placeholder="kcal" style="width:80px"><input data-id="fProt" type="number" placeholder="prot g" style="width:80px">
      <button data-act="foodAdd">+</button></div>
    ${L.food.map((f, i) => `<div class="row" style="padding:6px 0"><span class="grow">${esc(f.name)}</span><span class="muted">${f.kcal} kcal · ${f.protein} g</span><button class="ghost" data-act="foodDel" data-key="${i}" aria-label="Remove">✕</button></div>`).join('')}
    <p>Photo of a meal? Send it to Claude in chat; add the estimate here.</p>
  </div>
  <h2>Body + notes</h2>
  <div class="card">
    <div class="row"><input type="number" step="0.1" data-id="weight" placeholder="Weight kg (morning)" value="${esc(S.weights.find((w) => w.date === ui.date)?.kg ?? '')}"><button data-act="weight">Save</button></div>
    <textarea data-act="notes" placeholder="Notes: what went wrong, doubts for Claude" style="margin-top:8px;min-height:70px;font-family:inherit">${esc(L.notes)}</textarea>
  </div>
  <div class="row" style="margin-top:12px"><button class="primary grow" data-act="export">Export backup</button><button class="grow" data-act="import">Import</button></div>
  <p>Export daily and put the file in <code>career-plan/progress/</code> so Claude can read it.</p>`;
}

function viewPlan() {
  const P = S.progress;
  const examOf = (n) => S.settings.exams.find((e) => e.subj === n)?.date || '';
  const last7 = [...Array(7)].map((_, i) => addDays(new Date().toLocaleDateString('en-CA'), -i));
  const rate = last7.map((d) => { const b = buildDay(S.settings, d); const L = S.logs[d]; return L ? b.filter((x) => L.done[x.id]).length / b.length : 0; });
  const prot = last7.map((d) => (S.logs[d]?.food || []).reduce((a, f) => a + (+f.protein || 0), 0));
  const gymDays = last7.filter((d) => Object.keys(S.lifts).some((n) => S.lifts[n].some((h) => h.date === d))).length;
  return `
  <h1>Plan</h1>
  <h2>Last 7 days</h2>
  <div class="card"><div class="row"><span class="grow">Blocks done</span><b>${Math.round((rate.reduce((a, b) => a + b, 0) / 7) * 100)}%</b></div>
    <div class="row"><span class="grow">Avg protein</span><b>${Math.round(prot.reduce((a, b) => a + b, 0) / 7)} g</b></div>
    <div class="row"><span class="grow">Gym sessions</span><b>${gymDays}</b></div></div>
  <h2>Diagnostic</h2>
  <div class="card"><p>Answer honestly, then tap Got it / Missed. 70%+ marks the area's basics as known.</p>
    ${Object.entries(C().diagnostic).map(([area, qs]) => { const sc = S.diag[area]; const pct = sc ? Math.round((sc.filter(Boolean).length / qs.length) * 100) : null; return `
    <details><summary>${esc(area)} ${pct === null ? '' : `· <b>${pct}%</b>${pct >= 70 ? ' (known)' : ''}`}</summary>
      ${qs.map(([q, a], i) => `<div class="card"><div>${esc(q)}</div><details><summary class="muted">Show answer</summary>${esc(a)}</details>
        <div class="row"><button data-act="diag" data-key="${esc(area)}|${i}|1" class="${sc?.[i] === true ? 'primary' : ''}">Got it</button><button data-act="diag" data-key="${esc(area)}|${i}|0">Missed</button></div></div>`).join('')}
    </details>`; }).join('')}</div>
  <h2>3-2 semester</h2>
  ${C().subjects.map((s) => { const n = s.units.filter((_, i) => P[`${s.code}:${i}`]).length; return `
    <div class="card"><details><summary><b>${esc(s.name)}</b> <span class="muted">${esc(s.code)} · ${n}/${s.units.length}</span></summary>
      ${bar(n, s.units.length)}
      <p>${esc(s.book)}</p>
      <label class="f">Exam date<input type="date" data-act="examDate" data-key="${esc(s.name)}" value="${examOf(s.name)}"></label>
      ${s.units.map((u, i) => check('prog', `${s.code}:${i}`, P[`${s.code}:${i}`], esc(u))).join('')}
    </details></div>`; }).join('')}
  <h2>Placement roadmap</h2>
  ${C().roadmap.map((ph, pi) => { const n = ph.items.filter((_, i) => P[`road:${pi}:${i}`]).length; return `
    <div class="card"><details ${n < ph.items.length && pi < 2 ? 'open' : ''}><summary><b>${esc(ph.phase)}</b> <span class="muted">${n}/${ph.items.length}</span></summary>
      ${ph.items.map((it, i) => check('prog', `road:${pi}:${i}`, P[`road:${pi}:${i}`], esc(it))).join('')}
    </details></div>`; }).join('')}
  <h2>Books · software · sites</h2>
  ${Object.entries(C().resources).map(([k, v]) => `<div class="card"><details><summary>${esc(k)}</summary>${v.map((x) => `<p>• ${esc(x)}</p>`).join('')}</details></div>`).join('')}`;
}

function gymDayFor(date) {
  const L = log(date);
  if (L.gymDay != null) return L.gymDay;
  const sessions = Object.keys(S.logs).filter((d) => d < date && S.logs[d].gymDay != null).length;
  return sessions % C().gym.length;
}
function viewGym() {
  const wd = weekday(ui.date);
  const isGym = S.settings.day.gymDays.includes(wd);
  const di = gymDayFor(ui.date);
  const split = C().gym[di];
  const t = T();
  const delta = adjustKcal(S.weights, S.settings.profile.goal);
  const w = [...S.weights].sort((a, b) => a.date.localeCompare(b.date)).slice(-8);
  return `
  <h1>Gym</h1>
  <p>${isGym ? `Today: <b>${esc(split.day)}</b> · ${esc(S.settings.day.gymStart)}, ${esc(S.settings.day.gymMin)} min` : 'Rest day. Walk 30 min, stretch.'}</p>
  ${isGym ? `<div class="row"><span class="muted grow">Change day:</span>${C().gym.map((g, i) => `<button class="${i === di ? 'primary' : ''}" data-act="gymDay" data-key="${i}">${esc(g.day)}</button>`).join('')}</div>
  <div class="card">${split.ex.map(([name, sets, reps, start]) => {
    const hist = (S.lifts[name] || []).filter((h) => h.date !== ui.date);
    const sug = nextLoad(hist, start, name.match(/squat|deadlift|press|leg press/i) ? 2.5 : 1.25);
    const todayH = (S.lifts[name] || []).find((h) => h.date === ui.date);
    return `<div class="block"><div class="grow"><div class="title">${esc(name)}</div><div class="detail">${esc(sets)} × ${esc(reps)} @ ${esc(sug)} kg suggested</div></div>
      <input type="number" step="0.25" data-id="kg-${esc(name)}" value="${todayH?.kg ?? sug}" style="width:80px" aria-label="kg">
      <button data-act="lift" data-key="${esc(name)}|1" class="${todayH?.hit === true ? 'primary' : ''}">All reps</button>
      <button data-act="lift" data-key="${esc(name)}|0" class="${todayH?.hit === false ? 'primary' : ''}">Missed</button></div>`; }).join('')}</div>` : ''}
  <h2>Weight trend</h2>
  <div class="card">${w.length ? w.map((x) => `<div class="row"><span class="grow">${x.date}</span><b>${x.kg} kg</b></div>`).join('') : '<p>Log weight on Today, every morning.</p>'}
    <p>Target ${t.kcal} kcal (${S.settings.profile.goal}). ${delta ? `Trend says ${delta > 0 ? '+' : ''}${delta} kcal.` : 'No change needed.'}</p>
    ${delta ? `<button data-act="applyKcal" data-key="${delta}">Apply ${delta > 0 ? '+' : ''}${delta} kcal</button>` : ''}</div>`;
}

function viewDiet() {
  const t = T();
  const budget = S.settings.budgetWeek - S.settings.fixedWeeklyCost;
  const g = groceryList(C().pantry, budget, t.protein - 10);
  return `
  <h1>Diet</h1>
  <div class="card"><div class="grid2"><div>Calories<br><b>${t.kcal}</b></div><div>Protein<br><b>${t.protein} g</b></div><div>Carbs<br><b>${t.carbs} g</b></div><div>Fat<br><b>${t.fat} g</b></div></div>
    <p>Mess rice/curd/sambar: log calories only. Edit profile in Settings and these update.</p></div>
  <h2>This week's groceries · ₹${g.cost + S.settings.fixedWeeklyCost} of ₹${S.settings.budgetWeek}</h2>
  <div class="card">${g.list.map((i) => `<div class="row"><span class="grow">${esc(i.name)} × ${i.units}</span><span class="muted">₹${i.cost} · ${i.protein} g</span></div>`).join('')}
    <div class="row"><span class="grow">Basics (oil, salt, masala, onion, tomato)</span><span class="muted">₹${S.settings.fixedWeeklyCost}</span></div>
    <p>Covers ~${g.proteinPerDay} g protein/day on top of ~10 g from mess.${g.shortfall ? ` <span class="err">Short by ${g.shortfall} g/day: raise budget or add whey later.</span>` : ''}</p>
    <p>No fridge: buy eggs twice a week, keep dry goods airtight.</p></div>
  <h2>Recipes (induction · kadai · pan)</h2>
  ${C().recipes.map((r) => `<div class="card"><details><summary><b>${esc(r.name)}</b> <span class="muted">${esc(r.protein)} g · ${esc(r.kcal)} kcal</span></summary><p>${esc(r.how)}</p></details></div>`).join('')}
  <h2>Brands to consider</h2>
  <div class="card">${C().products.map((p) => `<p><b>${esc(p.item)}:</b> ${esc(p.candidates)}</p>`).join('')}<p>Check the current rating and price before buying; this list stores no ratings.</p></div>`;
}

function viewSkin() {
  const L = log(); const sk = C().skin;
  const missing = sk.essentials.filter((e) => !sk.owned.some((o) => o.toLowerCase().includes(e.toLowerCase().split(' ')[0])));
  return `
  <h1>Skin</h1>
  ${missing.length ? `<div class="banner">Missing essentials: <b>${esc(missing.join(', '))}</b>. Add them to "owned" in Settings once bought.</div>` : ''}
  <h2>Morning · ${S.settings.day.skinAM}</h2><div class="card">${sk.am.map((s, i) => check('skin', `am${i}`, L.skin[`am${i}`], esc(s))).join('')}</div>
  <h2>Night · ${S.settings.day.skinPM}</h2><div class="card">${sk.pm.map((s, i) => check('skin', `pm${i}`, L.skin[`pm${i}`], esc(s))).join('')}</div>
  <h2>Body</h2><div class="card">${sk.body.map((s, i) => check('skin', `b${i}`, L.skin[`b${i}`], esc(s))).join('')}</div>
  <h2>Owned</h2><div class="card"><div class="chips">${sk.owned.map((o) => `<span class="chip">${esc(o)}</span>`).join('')}</div></div>
  <p>${esc(sk.notes)}</p>`;
}

function viewJobs() {
  const jobs = [...S.jobs].sort((a, b) => STATUSES.indexOf(a.status) - STATUSES.indexOf(b.status) || (a.deadline || '9').localeCompare(b.deadline || '9'));
  return `
  <h1>Jobs</h1>
  <p>Claude's daily scout drops matches into <code>inbox/jobs.json</code>; they appear here. You press Submit on every application.</p>
  <div class="card">
    <input data-id="jTitle" placeholder="Role"><div class="grid2" style="margin-top:8px"><input data-id="jCompany" placeholder="Company"><input data-id="jDeadline" type="date"></div>
    <input data-id="jUrl" placeholder="Link (https://…)" style="margin-top:8px"><button data-act="jobAdd" style="margin-top:8px">Add job</button></div>
  ${jobs.map((j) => { const i = S.jobs.indexOf(j); return `<div class="card"><div class="row"><div class="grow"><b>${esc(j.title)}</b> · ${esc(j.company)}
      <p>${j.deadline ? `Deadline ${esc(j.deadline)}` : ''}${j.score ? ` · match ${Number(j.score) || 0}%` : ''}${j.source ? ` · ${esc(j.source)}` : ''}</p>${j.notes ? `<p>${esc(j.notes)}</p>` : ''}</div>
      <select data-act="jobStatus" data-key="${i}" style="width:auto">${STATUSES.map((s) => `<option ${s === j.status ? 'selected' : ''}>${s}</option>`).join('')}</select></div>
      <div class="row">${/^https?:\/\//.test(j.url || '') ? `<a class="btn" href="${esc(j.url)}" target="_blank" rel="noopener noreferrer">Open</a>` : ''}<button class="ghost" data-act="jobDel" data-key="${i}">Remove</button></div></div>`; }).join('') || '<p>No jobs yet.</p>'}
  <h2>Resume vault</h2>
  <div class="card"><input data-id="rName" placeholder="Version name, e.g. SDE v1"><textarea data-id="rText" placeholder="Paste resume text (Markdown fine)" style="margin-top:8px"></textarea><button data-act="resumeAdd" style="margin-top:8px">Save version</button></div>
  ${S.resumes.map((r, i) => `<div class="card"><details><summary><b>${esc(r.name)}</b> <span class="muted">${r.date}</span></summary><textarea readonly>${esc(r.text)}</textarea>
    <div class="row"><button data-act="resumeCopy" data-key="${i}">Copy</button><button class="ghost" data-act="resumeDel" data-key="${i}">Delete</button></div></details></div>`).join('')}`;
}

function viewSettings() {
  const p = S.settings.profile, d = S.settings.day;
  const f = (path, label, type = 'text', v) => `<label class="f">${label}<input type="${type}" data-act="set" data-key="${path}" value="${esc(v)}" ${type === 'number' ? 'step="any"' : ''}></label>`;
  const json = (key, label, val) => `<details class="card"><summary>${label}</summary><textarea data-id="json-${key}">${esc(JSON.stringify(val, null, 2))}</textarea>
    <button data-act="saveJson" data-key="${key}">Save</button> <span class="err" id="err-${key}"></span></details>`;
  return `
  <h1>Settings</h1><p>Every change re-plans the day, diet, gym and grocery list.</p>
  <h2>Profile</h2><div class="card grid2">
    ${f('profile.age', 'Age', 'number', p.age)}${f('profile.heightCm', 'Height cm', 'number', p.heightCm)}
    ${f('profile.weightKg', 'Weight kg', 'number', p.weightKg)}${f('profile.activity', 'Activity (1.2–1.8)', 'number', p.activity)}
    <label class="f">Goal<select data-act="set" data-key="profile.goal">${['bulk', 'recomp', 'cut'].map((g) => `<option ${g === p.goal ? 'selected' : ''}>${g}</option>`).join('')}</select></label>
    ${f('profile.kcalAdjust', 'Kcal adjust', 'number', p.kcalAdjust)}</div>
  <h2>Day</h2><div class="card grid2">
    ${f('day.wake', 'Wake', 'time', d.wake)}${f('day.sleep', 'Sleep', 'time', d.sleep)}
    ${f('day.planStart', 'Plan start', 'time', d.planStart)}${f('day.planEnd', 'Plan end', 'time', d.planEnd)}
    ${f('day.gymStart', 'Gym start', 'time', d.gymStart)}${f('day.gymMin', 'Gym minutes', 'number', d.gymMin)}
    ${f('day.skinAM', 'Skin AM', 'time', d.skinAM)}${f('day.skinPM', 'Skin PM', 'time', d.skinPM)}</div>
  <div class="card"><div class="muted">Gym days</div><div class="chips" style="margin-top:6px">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((x) => `<button class="chip ${d.gymDays.includes(x) ? 'on' : ''}" data-act="gymToggle" data-key="${x}">${x}</button>`).join('')}</div></div>
  <h2>Money + exams</h2><div class="card grid2">
    ${f('budgetWeek', 'Food budget ₹/week', 'number', S.settings.budgetWeek)}${f('fixedWeeklyCost', 'Basics ₹/week', 'number', S.settings.fixedWeeklyCost)}
    ${f('examLead', 'Exam mode days before', 'number', S.settings.examLead)}</div>
  <div class="card row"><span class="grow">Block reminders (while app is open)</span><button data-act="notify">${S.settings.notify ? 'On' : 'Off'}</button></div>
  <h2>Advanced (edit as JSON)</h2>
  ${json('settings.classes', 'Class timetable', S.settings.classes)}
  ${json('settings.day.meals', 'Meals', d.meals)}
  ${json('settings.day.fillers', 'Study block rotation', d.fillers)}
  ${json('settings.exams', 'Exams', S.settings.exams)}
  ${Object.keys(CONTENT_KEYS).map((k) => json('content.' + k, k[0].toUpperCase() + k.slice(1), C()[k])).join('')}
  <h2>Data</h2><div class="card row"><button data-act="export" class="grow">Export</button><button data-act="import" class="grow">Import</button><button data-act="reset" class="grow">Reset all</button></div>`;
}

const VIEWS = { Today: viewToday, Plan: viewPlan, Gym: viewGym, Diet: viewDiet, Skin: viewSkin, Jobs: viewJobs, Settings: viewSettings };

function render() {
  const main = document.getElementById('main');
  const y = window.scrollY;
  main.innerHTML = VIEWS[ui.tab]() + (ui.msg ? `<p class="err">${esc(ui.msg)}</p>` : '');
  document.getElementById('tabs').innerHTML = TABS.map((t) => `<button data-tab="${t}" ${t === ui.tab ? 'aria-current="page"' : ''}>${t}</button>`).join('');
  window.scrollTo(0, y);
  ui.msg = '';
}

// ---------- actions ----------
const val = (id) => document.querySelector(`[data-id="${CSS.escape(id)}"]`)?.value ?? '';
const setPath = (obj, path, v) => { const ks = path.split('.'); const last = ks.pop(); ks.reduce((o, k) => o[k], obj)[last] = v; };
const getPath = (obj, path) => path.split('.').reduce((o, k) => o?.[k], obj);

function download(name, text) {
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([text], { type: 'application/json' })), download: name });
  a.click(); URL.revokeObjectURL(a.href);
}

const ACT = {
  block: (k, el) => { log().done[k] = el.checked; },
  prog: (k, el) => { S.progress[k] = el.checked; },
  skin: (k, el) => { log().skin[k] = el.checked; },
  date: (_, el) => { if (el.value) ui.date = el.value; },
  notes: (_, el) => { log().notes = el.value; return 'norender'; },
  quickAdd: () => {
    const v = val('quickFood'); if (!v) return;
    const src = v[0] === 'r' ? C().recipes[+v.slice(1)] : C().mess[+v.slice(1)];
    log().food.push({ name: src.name, kcal: src.kcal, protein: v[0] === 'r' ? src.protein : 0 });
  },
  foodAdd: () => { const name = val('fName').trim(); if (!name) return; log().food.push({ name, kcal: Math.max(0, +val('fKcal') || 0), protein: Math.max(0, +val('fProt') || 0) }); },
  foodDel: (k) => { log().food.splice(+k, 1); },
  weight: () => {
    const kg = +val('weight'); if (!(kg > 25 && kg < 250)) { ui.msg = 'Weight must be 25–250 kg.'; return; }
    S.weights = S.weights.filter((w) => w.date !== ui.date).concat({ date: ui.date, kg });
    S.settings.profile.weightKg = [...S.weights].sort((a, b) => a.date.localeCompare(b.date)).at(-1).kg;
  },
  export: () => download(`tracker-${ui.date}.json`, JSON.stringify({ exportedAt: new Date().toISOString(), ...S }, null, 1)),
  import: () => document.getElementById('importFile').click(),
  diag: (k) => { const [area, i, ok] = k.split('|'); (S.diag[area] ??= [])[+i] = ok === '1'; },
  examDate: (k, el) => { S.settings.exams = S.settings.exams.filter((e) => e.subj !== k); if (el.value) S.settings.exams.push({ subj: k, date: el.value }); },
  gymDay: (k) => { log().gymDay = +k; },
  lift: (k) => {
    const [name, hit] = k.split('|'); const kg = +val('kg-' + name); if (!(kg >= 0)) return;
    log().gymDay = gymDayFor(ui.date);
    S.lifts[name] = (S.lifts[name] || []).filter((h) => h.date !== ui.date).concat({ date: ui.date, kg, hit: hit === '1' }).sort((a, b) => a.date.localeCompare(b.date));
  },
  applyKcal: (k) => { S.settings.profile.kcalAdjust = (+S.settings.profile.kcalAdjust || 0) + +k; },
  jobAdd: () => {
    const title = val('jTitle').trim(); if (!title) { ui.msg = 'Role is required.'; return; }
    const url = val('jUrl').trim(); if (url && !/^https?:\/\//.test(url)) { ui.msg = 'Link must start with http(s)://'; return; }
    S.jobs.push({ title, company: val('jCompany').trim(), url, deadline: val('jDeadline'), status: 'queued', source: 'manual' });
  },
  jobStatus: (k, el) => { S.jobs[+k].status = el.value; if (el.value === 'applied') S.jobs[+k].appliedOn = ui.date; },
  jobDel: (k) => { S.jobs.splice(+k, 1); },
  resumeAdd: () => { const name = val('rName').trim(), text = val('rText'); if (!name || !text) { ui.msg = 'Name and text required.'; return; } S.resumes.push({ name, text, date: ui.date }); },
  resumeCopy: (k) => { navigator.clipboard?.writeText(S.resumes[+k].text); ui.msg = 'Copied.'; },
  resumeDel: (k) => { if (confirm('Delete this resume version?')) S.resumes.splice(+k, 1); },
  set: (k, el) => {
    let v = el.value;
    if (el.type === 'number') { v = +v; if (!Number.isFinite(v)) { ui.msg = 'Enter a number.'; return; } }
    if (el.type === 'time' && !/^\d\d:\d\d$/.test(v)) return;
    setPath(S.settings, k, v);
  },
  gymToggle: (k) => { const g = S.settings.day.gymDays; S.settings.day.gymDays = g.includes(k) ? g.filter((x) => x !== k) : [...g, k]; },
  notify: async () => {
    if (!S.settings.notify && 'Notification' in window) { const p = await Notification.requestPermission(); S.settings.notify = p === 'granted'; if (p !== 'granted') ui.msg = 'Notifications blocked by the browser.'; }
    else S.settings.notify = false;
  },
  saveJson: (k) => {
    const err = document.getElementById('err-' + k);
    try {
      const v = JSON.parse(val('json-' + k));
      const old = getPath(S, k);
      if (Array.isArray(old) !== Array.isArray(v) || typeof old !== typeof v) throw new Error('Type must stay ' + (Array.isArray(old) ? 'a list [ ]' : 'an object { }'));
      setPath(S, k, v);
      buildDay(S.settings, ui.date); // throws early if timetable/meals are malformed
      ui.msg = 'Saved.';
    } catch (e) { err.textContent = 'Not saved: ' + e.message; return 'norender'; }
  },
  reset: () => { if (confirm('Erase ALL data and start fresh? Export first if unsure.')) S = fresh(); },
};

async function handle(e) {
  const t = e.target.closest('[data-tab],[data-act]'); if (!t) return;
  if (t.dataset.tab) { ui.tab = t.dataset.tab; render(); window.scrollTo(0, 0); return; }
  const isField = ['INPUT', 'SELECT', 'TEXTAREA'].includes(t.tagName) && t.type !== 'checkbox';
  if (e.type === 'click' && isField) return; // fields act on change/input
  if (e.type !== 'click' && !isField && t.type !== 'checkbox') return;
  if (e.type === 'click' && t.type === 'checkbox') return; // checkbox acts on change
  const r = await ACT[t.dataset.act]?.(t.dataset.key, t);
  save();
  if (r !== 'norender') render();
}
document.addEventListener('click', handle);
document.addEventListener('change', handle);
document.addEventListener('input', (e) => { if (e.target.dataset?.act === 'notes') handle(e); });

document.getElementById('importFile').addEventListener('change', async (e) => {
  const file = e.target.files[0]; if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    if (!isObj(data) || !isObj(data.settings)) throw new Error('not a tracker backup');
    delete data.exportedAt; S = merge(fresh(), data); save(); ui.msg = 'Imported.';
  } catch (err) { ui.msg = 'Import failed: ' + err.message; }
  e.target.value = ''; render();
});

// ---------- inbox from Claude's scheduled tasks (only when served over http) ----------
async function readInbox() {
  if (location.protocol === 'file:') return;
  try {
    const r = await fetch('../inbox/jobs.json', { cache: 'no-store' });
    if (r.ok) {
      const list = await r.json();
      let added = 0;
      for (const j of Array.isArray(list) ? list : []) {
        if (!j?.title || (j.url && S.jobs.some((x) => x.url === j.url))) continue;
        S.jobs.push({ title: String(j.title), company: String(j.company || ''), url: /^https?:\/\//.test(j.url || '') ? j.url : '', deadline: String(j.deadline || ''), score: +j.score || 0, notes: String(j.notes || ''), source: String(j.source || 'scout'), status: 'queued' });
        added++;
      }
      if (added) ui.msg = `${added} new job(s) from scout.`;
    }
  } catch { /* no inbox yet */ }
  try {
    const r = await fetch('../inbox/plan-updates.json', { cache: 'no-store' });
    if (r.ok) {
      const u = await r.json();
      if (u?.id && !S.appliedUpdates.includes(u.id) && isObj(u.patch)) {
        const before = JSON.stringify(S);
        S = merge(S, { settings: u.patch.settings, content: u.patch.content });
        try { buildDay(S.settings, ui.date); S.appliedUpdates.push(u.id); ui.msg = 'Plan updated by Claude: ' + (u.note || u.id); }
        catch { S = JSON.parse(before); ui.msg = 'Ignored a broken plan update.'; }
      }
    }
  } catch { /* none */ }
  save(); render();
}

// ---------- reminders ----------
let lastNotified = '';
setInterval(() => {
  if (!S.settings.notify || !('Notification' in window) || Notification.permission !== 'granted') return;
  const today = new Date().toLocaleDateString('en-CA'); const nm = nowMin();
  const b = buildDay(S.settings, today).find((x) => toMin(x.start) === nm);
  const key = today + (b?.id || '');
  if (b && key !== lastNotified) { lastNotified = key; new Notification(b.title, { body: `${b.start}–${b.end} ${b.detail || ''}` }); }
  if (ui.tab === 'Today' && isToday() && !document.activeElement?.matches('input,textarea,select')) render();
}, 30000);

if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js');
render();
readInbox();
