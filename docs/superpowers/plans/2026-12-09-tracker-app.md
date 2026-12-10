# Career + Body Tracker Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Offline minimalist PWA that plans and tracks the day, academics, placement, gym, diet, skin, jobs; everything recomputed from Settings.

**Architecture:** Static files, no build. Pure functions in `app/logic.js` (ES module, unit-tested with `node --test`); seed content in `app/data.js`; UI in `app/app.js`; state in `localStorage`. Served by `python -m http.server` from `career-plan/` so the app can also read `inbox/*.json` written by Claude's scheduled tasks.

**Tech Stack:** HTML, CSS, vanilla JS ES modules, Node 26 test runner, Python http.server.

**Spec:** `docs/design.md`

## Global Constraints
- No dependencies, no build step, works offline after first load (service worker).
- Every plan value comes from `state.settings`; defaults from `data.js`.
- Minimal UI: one column, neutral palette, one accent, system font, dark mode via `prefers-color-scheme`.
- No fabricated ratings; prices are user-editable defaults.

## Review Focus
- Times that end before start -> blocks clipped, no negative durations.
- Class timetable overlapping other blocks -> class wins, study block shrinks.
- Budget lower than staples cost -> grocery list drops lowest protein-per-rupee items, shows shortfall.
- Empty lift history -> suggested load = starting load, not NaN.
- Corrupt/older localStorage JSON -> app falls back to defaults merged with what parses.

---

### Task 1: logic.js core
**Files:** Create `app/logic.js`, `tests/logic.test.mjs`
**Produces:**
- `targets(profile) -> {kcal, protein, fat, carbs}` (Mifflin-St Jeor, activity factor, goal delta: bulk +250, cut -400, recomp 0; protein 1.8 g/kg)
- `buildDay(settings, date) -> Block[]` `{id, start:'HH:MM', end, kind, title, detail}` from wake/sleep, classes for weekday, gym, meals, study fills.
- `examMode(date, exams, leadDays) -> {on, exam, daysLeft}`
- `groceryList(items, budget, proteinTarget) -> {list, cost, proteinPerDay, shortfall}` greedy by protein per rupee.
- `nextLoad(history, start, step) -> kg`: +step if last session hit all reps, same otherwise, -10% after 3 misses.
- `adjustKcal(weights, goal) -> delta` from 14-day trend.
- [ ] tests for each incl. Review Focus cases; `node --test tests/` PASS.

### Task 2: data.js seed
Subjects + units (3-2 syllabus), class timetable grid, roadmap phases, DSA topics, CS-core topics, gym split, no-fridge recipes, pantry items with editable prices/protein, skin routine, books, software, resources, diagnostic questions.

### Task 3: UI (index.html, style.css, app.js)
Tabs: Today, Plan, Gym, Diet, Skin, Jobs, Settings. Check-offs, logs, export/import JSON, inbox fetch, reminders via Notification API.

### Task 4: PWA + run
`manifest.json`, `sw.js`, `start.ps1`, `README.md`. Verify in browser.
