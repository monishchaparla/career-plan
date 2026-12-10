import { test } from 'node:test';
import assert from 'node:assert/strict';

// Fake browser storage with a size limit, like the real ~5 MB localStorage.
const mem = new Map();
let limit = Infinity;
globalThis.window = globalThis;
globalThis.localStorage = {
  getItem: (k) => mem.get(k) ?? null,
  setItem: (k, v) => { if (String(v).length > limit) throw new Error('QuotaExceededError'); mem.set(k, String(v)); },
  removeItem: (k) => mem.delete(k),
};
let alerts = 0;
globalThis.alert = () => { alerts++; };

const { setState, getState } = await import('../web/src/lib/store.ts');
const KEY = 'tracker-v2';

test('full storage drops oldest cached lessons and still saves the change', () => {
  const big = 'x'.repeat(1500);
  limit = JSON.stringify(getState()).length + 3500; // room for the plan plus two lessons
  setState((d) => { d.lessons.old = { title: big, generatedAt: '2026-01-01' }; d.lessons.mid = { title: big, generatedAt: '2026-02-01' }; });
  setState((d) => { d.lessons.new = { title: big, generatedAt: '2026-03-01' }; d.progress.x = true; });
  const saved = JSON.parse(mem.get(KEY));
  assert.equal(saved.progress.x, true, 'the new change is saved');
  assert.deepEqual(Object.keys(saved.lessons).sort(), ['mid', 'new'], 'only the oldest lesson was dropped');
  assert.equal(alerts, 0);
});

test('alerts when the change cannot fit even with no lessons', () => {
  setState((d) => { d.notes = 'y'.repeat(10000); });
  assert.equal(alerts, 1);
});
