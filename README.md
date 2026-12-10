# Tracker

Offline planner for day, 3-2 semester, placement prep, gym, diet, skin, jobs.

## Run
1. Run `start.ps1` (needs Python). Opens http://localhost:8765/app/.
2. In Chrome/Edge: menu → "Install app" to get it as a window.

## Daily loop
- Tick blocks, log food (mess = calories only), log morning weight.
- 19:50: Today → Export backup → move the file into `progress/`.
- Food photo or doubt: send to Claude in chat.

## Where things live
- `app/data.js` — default plan content (also editable in Settings → Advanced).
- `app/logic.js` — scheduling, targets, grocery, gym load maths. Tests: `node --test`.
- `inbox/jobs.json` — job scout drops matches here; app imports on open.
- `inbox/plan-updates.json` — `{ "id", "note", "patch": { "settings": {}, "content": {} } }` applied once.
- Design: `docs/design.md`. Plan: `docs/superpowers/plans/2026-12-09-tracker-app.md`.

Data lives in the browser (localStorage) per device. Export often.
