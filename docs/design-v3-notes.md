# v3 redesign notes (2026-12-09)

Adds to `design-v2-ecosystem.md`. Canvas page "v3 redesign" shows the new screens; v1 screens stay for comparison.

## Defects found in v1 screens → fix in v3
| # | Defect | Fix |
|---|---|---|
| 1 | Topic page is one 1,600 px scroll; hard to resume | Lesson player: tabs Learn · Animate · Watch · Visualize · Practice · Check, progress per tab, resume where left |
| 2 | Videos and visualisers only link out | Play inside the app where the site allows framing; else open beside (desktop) / new tab (phone) |
| 3 | Active tab shown by colour only | Pill + bold label on active tab |
| 4 | Many 11 px grey captions | Minimum 12 px; captions 13 px |
| 5 | Home repeats Today; no quick logging | Home = Now + daily digest + quick actions (+protein, +water, focus); centre (+) in nav |
| 6 | No spaced review | Review queue (FSRS scheduling), confidence 1–5, interleaved subjects |
| 7 | No sync / offline state | Status dot in header: synced · offline · syncing |
| 8 | Mock buttons were spans | Real buttons and links in build (a11y) |
| 9 | Daily updates scattered | "Today's updates" digest: tech, jobs, internships, content refreshed, sources swapped |
| 10 | Desktop frames fixed width | Fluid three-pane on desktop (tree · lesson · sources/notes) |
| 11 | No empty / error / dark states | Each list gets an empty state; dark theme designed |
| 12 | Workout has no visual form | Form video on top of each exercise; cues + common mistakes; exercise library |
| 13 | Sources scattered | Sources hub: account quick-launch + ranked sources per subject, "better source found" badge |

## Learning science applied
Retrieval practice and spaced practice are the two "high utility" techniques (Dunlosky et al., 2013).
So every topic ends in recall questions, cards enter an FSRS review queue, review mixes subjects
(interleaving), and confidence ratings re-schedule weak cards sooner.

## Embedding: what can live inside the app
| Source | In-app? | How |
|---|---|---|
| YouTube | Yes | youtube-nocookie iframe, start/end timestamps |
| see-algorithms.com | Yes | official embed URLs (e.g. `/sorting/embed/MergeSort`) |
| Python Tutor | Yes (verify) | iframe-embed page with code in URL |
| Algorithm Visualizer | Likely | `#embed` mode (verify domain) |
| Claude animated explainers | Yes, always | generated per topic as step-by-step HTML/SVG animation inside the page |
| Manim videos | Yes | optional: Claude writes Manim script, rendered nightly on the Acer Nitro, MP4 embedded; reviewed for overlap before publishing |
| VisuAlgo, USFCA, CrypTool, Wokwi, Coursera, GFG, LeetCode, LinkedIn | Check per site | if framing is blocked: open beside / new tab |
Daily content task checks each embed (loads, not blocked, not removed) and swaps in the backup.

## Exercise form videos
Default: Claude picks one technique video per exercise from reputable coaches, embeds it with the
key timestamp, plus 3 cues and 2 common mistakes. Option: MuscleWiki API (1,900+ exercises, 7,700+
videos; API needs a paid tier) if budget allows. Fallback: free-exercise-db images.

## Course picks (candidates, verified by the research task before linking)
- DSA: Princeton Algorithms I/II (Coursera, free), UCSD DSA Specialization, Stanford Algorithms Specialization
- ML: Andrew Ng Machine Learning Specialization; Deep Learning Specialization later
- CNS: Stanford Cryptography I (Dan Boneh)
- Embedded: UC Irvine IoT and Embedded Systems
- Cloud: AWS / Google Cloud fundamentals on Coursera or AWS Skill Builder
- OOSE: a software design and architecture specialization (to verify)
All Coursera links open your own logged-in account; audit mode is free.

## Daily automation additions
- 07:45 research task also writes: new tech items, new better sources, course launches.
- 08:00 content task also writes: animated explainer for each new topic, form videos for new exercises.
- Digest screen lists everything that changed since yesterday.
