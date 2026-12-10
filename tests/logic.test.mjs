import { test } from 'node:test';
import assert from 'node:assert/strict';
import { targets, buildDay, examMode, groceryList, nextLoad, adjustKcal, toMin } from '../app/logic.js';

const profile = { age: 19, heightCm: 183, weightKg: 74, activity: 1.45, goal: 'bulk' };

test('targets: lean bulk for 19y 183cm 74kg', () => {
  const t = targets(profile);
  assert.equal(t.kcal, 2850);
  assert.equal(t.protein, 133);
  assert.ok(t.carbs > 0 && t.fat > 0);
  assert.equal(targets({ ...profile, goal: 'cut' }).kcal, 2200);
});

const settings = {
  day: {
    wake: '06:00', sleep: '22:00', planStart: '08:00', planEnd: '20:00',
    gymStart: '16:20', gymMin: 105, gymDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    meals: [{ name: 'Breakfast', at: '07:00', min: 15 }, { name: 'Lunch', at: '12:20', min: 30 }, { name: 'Dinner', at: '18:05', min: 30 }],
    fillers: ['DSA', 'CS core', 'Build'],
  },
  classes: {
    Mon: [{ start: '09:00', end: '10:40', subj: 'ML' }, { start: '10:40', end: '12:20', subj: 'CNS LAB', lab: true },
          { start: '13:30', end: '15:10', subj: 'OOSE' }],
  },
  exams: [], examLead: 14,
};

const noOverlap = (blocks) => {
  for (let i = 1; i < blocks.length; i++) assert.ok(toMin(blocks[i].start) >= toMin(blocks[i - 1].end), `${blocks[i - 1].title} overlaps ${blocks[i].title}`);
  for (const b of blocks) assert.ok(toMin(b.end) > toMin(b.start), `${b.title} has no duration`);
};

test('buildDay Monday: classes, meals, gym present, no overlaps, covers wake to sleep', () => {
  const d = buildDay(settings, '2026-12-14'); // Monday
  noOverlap(d);
  assert.equal(d[0].start, '06:00');
  assert.equal(d.at(-1).end, '22:00');
  assert.ok(d.some((b) => b.kind === 'class' && b.title.includes('ML')));
  assert.ok(d.some((b) => b.kind === 'gym' && b.start === '16:20' && b.end === '18:05'));
  assert.ok(d.some((b) => b.kind === 'meal' && b.title === 'Lunch'));
  assert.ok(d.some((b) => b.kind === 'study'));
});

test('buildDay: class wins over overlapping meal; meal trimmed', () => {
  const s = structuredClone(settings);
  s.day.meals[1] = { name: 'Lunch', at: '12:00', min: 40 }; // overlaps class until 12:20
  const d = buildDay(s, '2026-12-14');
  noOverlap(d);
  const lunch = d.find((b) => b.title === 'Lunch');
  assert.equal(lunch.start, '12:20');
});

test('buildDay: late gym keeps full length, dinner moves after it', () => {
  const s = structuredClone(settings);
  s.day.gymStart = '17:00';
  const d = buildDay(s, '2026-12-14');
  noOverlap(d);
  const gym = d.find((b) => b.kind === 'gym');
  assert.equal(gym.end, '18:45');
  assert.equal(d.find((b) => b.title === 'Dinner').start, '18:45');
});

test('buildDay: no gym on rest day, sleep before wake clipped safely', () => {
  const s = structuredClone(settings);
  s.day.gymDays = [];
  const d = buildDay(s, '2026-12-13'); // Sunday
  assert.ok(!d.some((b) => b.kind === 'gym'));
  noOverlap(d);
  s.day.sleep = '05:00'; // nonsense: earlier than wake
  noOverlap(buildDay(s, '2026-12-13'));
});

test('buildDay: exam mode swaps fillers to exam subject', () => {
  const s = structuredClone(settings);
  s.exams = [{ subj: 'ML', date: '2026-12-20' }];
  const d = buildDay(s, '2026-12-14');
  assert.ok(d.some((b) => b.kind === 'study' && b.title.includes('Exam: ML')));
});

test('examMode', () => {
  assert.deepEqual(examMode('2026-12-14', [], 14), { on: false, exam: null, daysLeft: null });
  const r = examMode('2026-12-14', [{ subj: 'ML', date: '2026-12-20' }, { subj: 'CNS', date: '2027-04-01' }], 14);
  assert.equal(r.on, true); assert.equal(r.daysLeft, 6); assert.equal(r.exam.subj, 'ML');
  assert.equal(examMode('2026-12-21', [{ subj: 'ML', date: '2026-12-20' }], 14).on, false);
});

const items = [
  { name: 'Soya chunks 200g', price: 50, protein: 104, max: 3 },
  { name: 'Eggs x6', price: 45, protein: 36, max: 10 },
  { name: 'Peanuts 500g', price: 90, protein: 125, max: 1 },
  { name: 'Cashews 200g', price: 250, protein: 36, max: 1 },
];

test('groceryList: stays in budget, best protein per rupee first', () => {
  const g = groceryList(items, 1000, 100);
  assert.ok(g.cost <= 1000);
  assert.equal(g.list.find((i) => i.name.startsWith('Soya')).units, 3);
  assert.ok(!g.list.some((i) => i.name.startsWith('Cashews')));
});

test('groceryList: tiny budget reports shortfall', () => {
  const g = groceryList(items, 60, 130);
  assert.ok(g.cost <= 60);
  assert.ok(g.shortfall > 0);
});

test('nextLoad', () => {
  assert.equal(nextLoad([], 20, 2.5), 20);
  assert.equal(nextLoad([{ kg: 40, hit: true }], 20, 2.5), 42.5);
  assert.equal(nextLoad([{ kg: 40, hit: false }], 20, 2.5), 40);
  assert.equal(nextLoad([{ kg: 40, hit: false }, { kg: 40, hit: false }, { kg: 40, hit: false }], 20, 2.5), 36);
});

test('adjustKcal', () => {
  const w = (a, b) => [{ date: '2026-12-01', kg: a }, { date: '2026-12-14', kg: b }];
  assert.equal(adjustKcal(w(74, 74), 'bulk'), 150);
  assert.equal(adjustKcal(w(74, 74.5), 'bulk'), 0);
  assert.equal(adjustKcal(w(74, 76), 'bulk'), -150);
  assert.equal(adjustKcal(w(74, 74), 'cut'), -150);
  assert.equal(adjustKcal([{ date: '2026-12-14', kg: 74 }], 'bulk'), 0);
});
