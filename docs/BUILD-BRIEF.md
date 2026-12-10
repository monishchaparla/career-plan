# Build brief: Next.js app in `web/`

Read this before writing code in `web/`. Designs: `docs/design-v2-ecosystem.md`, `docs/design-v3-notes.md`
(canvas: https://claude.ai/artifact/9kAieUw8Yf5TRqhrkGYpoC, page "v3 redesign").

## Stack and conventions
- Next.js 16.5 App Router, React 19.3, Tailwind 4, TypeScript. This Next has breaking changes: read
  `web/node_modules/next/dist/docs/` for anything you are unsure of. Page `params` / `searchParams` are Promises
  (`const { id } = await params` in server components, or `use(params)` / `useParams()` in client components).
- All pages that touch state are client components (`"use client"`). State: `useStore(selector)` and `setState(draft => {...})`
  from `@/lib/store`. Selectors return a slice as-is (never build new arrays/objects inside the selector); derive with `useMemo`.
  Use `logFor(s, date)` for a day log and `today()` for the date key. Persisted in localStorage (key `tracker-v2`).
- Planner logic (tested): `@/lib/logic` (`targets`, `buildDay`, `examMode`, `groceryList`, `nextLoad`, `adjustKcal`, `toMin`, `weekday`).
  Seed content: `@/lib/data` (also copied into `state.content`). Subject `units` may be strings (unit titles) or
  `{ title, topics: string[] }` after a syllabus upload: handle both.
- UI kit: `@/components/ui` (`Card`, `PageHeader`, `Section`, `Button`, `LinkButton`, `Chip`, `Bar`, `Empty`, `Field`, `inputCls`, `YouTube`).
  Icons: `Icon` from `@/components/AppShell` (pass an SVG path string). Theme toggle: `ThemeToggle` from the same file.
- Colours only through tokens: `bg-bg bg-card bg-soft text-fg text-muted border-line bg-accent text-accent bg-accent-soft text-accent-fg
  bg-ok-soft text-ok bg-warn-soft text-warn bg-bad-soft text-bad bg-fit-soft text-fit bg-inv text-inv-fg`. Never raw hex. Must look right in light and dark.
- Minimal, one column on phone, two columns on desktop where useful (`md:grid md:grid-cols-2`). Touch targets >= 44px. Real `<button>` / `<a>` / `<label>`.
  Text minimum 12px. One primary button per screen.
- Claude: call the app's routes from the client with `streamPost` / `postJson` from `@/lib/api`. Never import `@/lib/claude` in client code.
  Routes: `POST /api/ask {messages, context}` (stream) · `POST /api/hint {title, content, level 1-4, attempt, language}` (stream) ·
  `GET /api/leetcode?slug=` · `POST /api/lesson {topic, subject, unit, book, track}` → Lesson JSON + `cards` ·
  `POST /api/video {query, kind: "lesson"|"exercise"}` → `{youtubeId, title, channel}` · `POST /api/syllabus` FormData `file`, `semester` ·
  `POST /api/food {image(base64, no prefix), mediaType, hint}`. Every route can fail (no key, rate limit): show the error text inline with a Retry button.
- External sites that block iframes (Coursera, LeetCode, GfG, LinkedIn, VisuAlgo): open in a new tab (`target="_blank" rel="noopener noreferrer"`).
  YouTube: `YouTube` component with a real id only (ids come from `/api/video`; cache in `state.videos[key]`). Never invent video ids or URLs.
- Do not edit shared files: `src/lib/*`, `src/components/*`, `src/app/layout.tsx`, `src/app/globals.css`, `src/app/api/*`.
  If you truly need a change there, write it in your final report instead.
- Check your work: `npx tsc --noEmit` and `npx eslint <your files>` from `web/`. Do not run `next build` or `next dev` (other builders run in parallel). Do not commit.

## Routes (owner)
- Home `/`, `/today`, `/focus`, `/settings`, `/ask` — builder A
- `/fitness`, `/fitness/food`, `/fitness/workout`, `/fitness/diet`, `/fitness/wellbeing` — builder B
- `/study`, `/study/semester`, `/study/subject/[code]`, `/study/lesson/[id]`, `/study/review`, `/study/sources`, `/study/upload`, `/study/career` — builder C
- `/career`, `/career/dsa`, `/career/dsa/[slug]`, `/career/resume`, `/career/applications` — builder D
