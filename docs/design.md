# Career + Body Tracker — Design (2026-12-09)

## Intent
One offline app that runs your whole day: college (attendance only), placement prep toward 60 LPA,
3-2 semester exams, gym, no-fridge diet, acne routine, resumes. Every block gets a check-off, and
each day's log is saved, so Claude can read it at check-ins and adjust the plan.

## Facts it is built on
- 3rd year CSE, Andhra University, Vizag. 3-2 classes started 07-12-2026 (room A03, Mon-Sat).
- 3-2 subjects: CS3201 OOSE, CS3202 ML, CS3203 CNS, CS3204 Cloud Computing (PE-II),
  CS3205 Embedded Systems (OE-II); labs CS3206 OOSE, CS3207 ML (R + WEKA), CS3208 CNS (C/Java,
  Wireshark, snort), CS3209 ES (MSP430/8051/Arduino/RPi). 2-month internship after 3-2.
- Placements Aug-Oct 2027. Target: SDE core + AI edge.
- 19 yrs, 183 cm, 74 kg, gym on/off, no injuries. Eggetarian hosteller, induction + kadai + pan,
  no fridge. Has oats + peanut butter. Mess: rice, sometimes curd/sambar (count kcal, not protein).
  Food budget Rs 800-1200/week. Commercial gym.
- Skin: acne/oily. Uses tretinoin, azelaic acid gel, salicylic face wash, neem body soap,
  pre/probiotic, calcium, magnesium glycinate.
- Sleep 22:00-06:00. Planned day 08:00-20:00; nothing after 20:00.
- Laptops: Asus Vivobook 15 Pro OLED M6500QF, Acer Nitro V15 (GPU models to confirm in app).

## Research findings that shape the plan
- 60 LPA from a state-university campus drive is rare; such offers come mostly through off-campus
  hiring at top product / AI firms. Campus drives are the safety net, off-campus is the main route.
- Fresher JDs (2026): Python backend / full-stack still the largest share; AI skills (RAG, agents,
  LLM apps) appear in ~half of JDs and are the differentiator; deployed public projects matter most.
- Big-tech summer-2027 intern windows (Google, Microsoft) closed mid-2026. Use the required
  2-month internship slot for the best reachable internship; apply Dec-Feb to startups/mid-size firms.

## Goals / non-goals / anti-goals
- Goals: minute-level daily timetable with check-offs; 3-2 subject unit tracker with exam countdown;
  placement roadmap with diagnostic placement; DSA tracker; resume vault + application tracker;
  gym log with progressive overload; diet log with protein/kcal and weekly budget grocery list;
  AM/PM skin checklist; books + software list; weekly review with streaks; daily JSON export.
- Non-goals now: cloud sync, logins, in-app AI (chosen: Claude via chat), notifications server.
- Anti-goals: fake product ratings or salary numbers; medical dosing advice; a plan so packed that one
  missed day breaks it (every day has a buffer block).

## Approaches considered (AI engine)
1. No in-app AI; Claude via chat + daily log — **picked**: free, offline, ships fastest.
2. Local Ollama vision model on Nitro — private but laptop-bound, rough estimates.
3. Claude API key in app — best quality, monthly cost.
App type picked earlier: local-first PWA, sync later.

## How it is built
- Plain HTML + CSS + JS, no build step, in `career-plan/app/`. Open `index.html` or serve locally;
  installable as PWA (manifest + service worker) on laptop and phone.
- Data: `localStorage` state; "Export day" button saves `progress-YYYY-MM-DD.json`
  (user moves it into `career-plan/progress/`); "Import" restores. Plan content lives in `app/data.js`
  so Claude can update the plan by editing one file.
- Tabs: Today, Academics, Placement, Gym, Diet, Skin, Resources, Review.

## Everything customizable, auto-adjusting (user request 2026-12-09)
A Settings tab holds every input; nothing in the plan is hard-coded. Changing an input recomputes:
- Profile (age, height, weight, goal bulk/cut/recomp, activity) -> kcal + protein targets,
  meal portions, weekly weigh-in trend adjusts kcal by +/-150 if weight stalls or jumps.
- Wake/sleep, planned window, gym time + length, meal minutes -> whole day timetable regenerates.
- Class timetable (editable grid, prefilled from the 3-2 image) -> class blocks + "study this
  subject in class" mapping.
- Exam dates -> exam mode switches on automatically N days before (N editable).
- Pantry + weekly budget + item prices -> grocery list and recipes use only owned/affordable items.
- Skin products owned -> AM/PM checklist; missing essentials flagged.
- Gym days/split, lifts done -> next session weight auto-suggested (progressive overload).
- Diagnostic scores + missed tasks -> roadmap pace shifts; unfinished blocks roll to next free slot.
All lists (subjects, units, topics, exercises, recipes, resources, companies) are add/edit/delete.

## Automation (user request 2026-12-09)
Fully automatic job applying is out: job sites ban bots (accounts get blocked), CAPTCHAs block it,
and each application sends personal data, which needs the user's yes. Built instead:
- Daily job scout (Claude scheduled task, local): searches new internship/fresher postings, scores
  each against profile + skills, adds matches to the app's Apply Queue with link and deadline.
- Per job: Claude drafts a tailored resume variant (facts from the resume vault only) and a short note.
- Apply step: user taps Apply in the queue; Claude can pre-fill the form in the browser, user
  reviews and presses Submit. Tracker then moves it to Applied and sets a follow-up date.
- Daily check-in task (20:00): reads the exported log, rolls over missed blocks, adjusts tomorrow.
- Weekly review task (Sun): weight trend -> kcal, lifts -> loads, scores -> roadmap pace,
  budget -> grocery list.
- In-app local reminders (PWA notifications) for each block start, meals, skin AM/PM, sleep.

## UI
Minimalist: one column, neutral palette, one accent, system font, no icons clutter, big tap targets,
dark mode, bottom tab bar on phone. Today screen shows only the current block, next block, and a
check button; details one tap away.

## Daily template (default values; Mon-Fri; Sat/Sun variants in app)
| Time | Block |
|---|---|
| 06:00-08:00 | Wake, water, AM skin, cook oats+eggs, eat (15 min), 45 min DSA warm-up |
| 08:00-08:50 | DSA: 1-2 timed problems on today's pattern |
| 08:50-09:00 | Walk to A03 |
| 09:00-12:20 | Classes. Theory period = study that subject's unit from the tracker; lab = do lab |
| 12:20-12:50 | Lunch: mess rice + carried egg/soya side |
| 12:50-13:30 | CS-core flashcards (OOP / DBMS / OS / CN) |
| 13:30-16:00 | Classes / Self-study / NCC slot (if not enrolled in NCC/NSS: deep work) |
| 16:00-16:20 | Pre-gym snack: banana + PB / chana |
| 16:20-18:05 | Gym (warm-up, main lifts, accessories, 10 min cardio) |
| 18:05-18:35 | Cook + eat dinner side (soya/egg bhurji) with mess rice |
| 18:35-19:50 | Build block: project / AI / system design (per roadmap week) |
| 19:50-20:00 | Log day, export, plan tomorrow |
| 20:00-22:00 | Free. PM skin 21:30. Lights out 22:00 |
Sunday: weekly contest practice, weekly review, grocery run, cook soya batch, rest day.

## Placement roadmap (editable in app)
- Wk 1 (Dec 9-15): diagnostic tests, install software, set up GitHub/LeetCode.
- Dec-Feb: C++ (DSA language) + Python; DSA basics to intermediate; OOP (overlaps OOSE); SQL/DBMS;
  Git/Linux; Project 1 (full-stack + RAG app). Apply for summer internships.
- Mar-Apr: trees, graphs, heaps, DP; OS + CN (overlaps CNS); Project 2 (agentic AI app, deployed).
- Exam weeks: academics take the build block and morning DSA drops to 30 min.
- May-Jul: internship; LLD + HLD basics; resume v2; mock interviews; contest rating push.
- Aug-Oct: placement season: company-wise sheets, mocks, off-campus applications.

## Diet (lean bulk ~2,800 kcal, ~130 g protein)
No-fridge staples: eggs (room temp, use within ~7 days), soya chunks, roasted chana, peanuts, oats,
peanut butter, besan, moong dal, sattu, bananas, mess curd/rice. Weekly grocery list priced to stay
inside Rs 800-1200. Product picks only with sourced ratings, researched at build time.

## Skin (acne/oily) — checklist, not medical advice
AM: gentle wash, azelaic acid, light moisturizer, sunscreen SPF 50. PM: gentle wash, tretinoin
pea-size on dry skin, moisturizer. Salicylic wash once daily, not stacked with tretinoin on the
same night if it stings. Missing items flagged: sunscreen, moisturizer. Confirm tretinoin is
dermatologist-prescribed.

## Left to the builder
Exact exercise split, recipe list, flashcard decks, diagnostic questions, resource links.
