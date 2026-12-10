"use client";
// Local-first app state: one object in localStorage, read through useStore(selector).
// Selectors must return a slice of state as-is (no new arrays/objects) or React re-renders forever;
// derive values in the component with useMemo.
import { useSyncExternalStore } from "react";
import { DEFAULT_SETTINGS, SUBJECTS, ROADMAP, DIAGNOSTIC, GYM_SPLIT, RECIPES, MESS, PANTRY, PRODUCTS, SKIN, RESOURCES } from "./data.js";

export type FoodEntry = { name: string; kcal: number; protein: number; at?: string };
export type DayLog = { done: Record<string, boolean>; food: FoodEntry[]; skin: Record<string, boolean>; notes: string; water?: number; gymDay?: number; focusMin?: number };
export type ReviewCard = { id: string; front: string; back: string; subject: string; due: string; interval: number; ease: number };
export type AnimStep = { title: string; text: string; math?: string; boxes: { label: string; value: string; hot?: boolean }[] };
export type Lesson = {
  topicId: string; title: string; simple: string; analogy?: string;
  animation: AnimStep[];
  video?: { query: string; youtubeId?: string; start?: number; end?: number; why?: string };
  visual?: { name: string; url: string; embeddable: boolean; why: string };
  read: { book: string; section: string; free?: string }[];
  practice: { task: string; code?: string; language?: string; links?: { name: string; url: string }[] };
  quiz: { q: string; options: string[]; answer: number; why: string }[];
  sources: { type: string; name: string; url: string; why: string; score: number }[];
  askPrompt: string; generatedAt: string; by?: string;
};
export type DsaProblem = { slug: string; title: string; difficulty?: string; status: "todo" | "trying" | "solved" | "revisit"; notes: string; tags?: string[]; content?: string; hints?: string[]; updated: string };
export type Job = { title: string; company: string; url: string; deadline: string; status: string; score?: number; notes?: string; source?: string; appliedOn?: string; openedOn?: string };
export type ChatMsg = { role: "user" | "assistant"; content: string; context?: string };

const content = { subjects: SUBJECTS, roadmap: ROADMAP, diagnostic: DIAGNOSTIC, gym: GYM_SPLIT, recipes: RECIPES, mess: MESS, pantry: PANTRY, products: PRODUCTS, skin: SKIN, resources: RESOURCES };

export const initialState = {
  settings: DEFAULT_SETTINGS as Omit<typeof DEFAULT_SETTINGS, "exams"> & { exams: { subj: string; date: string }[] } & { budgetOverride?: Record<string, number>; extraGroceries?: { name: string; price: number; when: "today" | "week" | "always"; week: string }[] },
  content,
  logs: {} as Record<string, DayLog>,
  progress: {} as Record<string, boolean>,
  lifts: {} as Record<string, { date: string; kg: number; hit: boolean }[]>,
  weights: [] as { date: string; kg: number }[],
  diag: {} as Record<string, boolean[]>,
  jobs: [] as Job[],
  resumes: [] as { name: string; text: string; date: string }[],
  review: [] as ReviewCard[],
  lessons: {} as Record<string, Lesson>,
  dsa: {} as Record<string, DsaProblem>,
  chat: [] as ChatMsg[],
  videos: {} as Record<string, { youtubeId: string; title?: string; channel?: string }>,
};
export type AppState = typeof initialState;

const KEY = "tracker-v2";
const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x);
function merge<T>(base: T, over: unknown): T {
  if (!isObj(base) || !isObj(over)) return (over === undefined ? base : over) as T;
  const out: Record<string, unknown> = { ...base };
  for (const k of Object.keys(over)) out[k] = merge((base as Record<string, unknown>)[k], over[k]);
  return out as T;
}

let state: AppState = initialState;
let loaded = false;
const subs = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  const raw = localStorage.getItem(KEY);
  if (!raw) return;
  try { state = merge(structuredClone(initialState), JSON.parse(raw)); }
  catch { localStorage.setItem(`${KEY}-corrupt-${Date.now()}`, raw); } // keep the bad copy, never lose data
}

export function getState(): AppState { load(); return state; }

export function setState(fn: (draft: AppState) => void) {
  load();
  const next = structuredClone(state);
  fn(next);
  state = next;
  save();
  subs.forEach((f) => f());
}

export function replaceState(next: AppState) { state = merge(structuredClone(initialState), next); save(); subs.forEach((f) => f()); }

// localStorage holds ~5 MB. When full, drop cached lessons (they can be regenerated) oldest first, then retry.
// Returns false when the change could not be saved even with no lessons left.
export function save(): boolean {
  const ids = Object.keys(state.lessons).sort((a, b) => (state.lessons[a].generatedAt ?? "").localeCompare(state.lessons[b].generatedAt ?? ""));
  for (;;) {
    try { localStorage.setItem(KEY, JSON.stringify(state)); return true; }
    catch {
      const id = ids.shift();
      if (id === undefined) break;
      const lessons = { ...state.lessons };
      delete lessons[id];
      state = { ...state, lessons };
    }
  }
  alert("Storage is full, so this change is NOT saved. Open Settings and export a backup now.");
  return false;
}

const subscribe = (f: () => void) => { subs.add(f); return () => subs.delete(f); };

export function useStore<T>(select: (s: AppState) => T): T {
  return useSyncExternalStore(subscribe, () => select(getState()), () => select(initialState));
}

export const today = () => new Date().toLocaleDateString("en-CA");
export const emptyLog = (): DayLog => ({ done: {}, food: [], skin: {}, notes: "" });
const EMPTY: DayLog = emptyLog(); // stable reference for selectors
export function logFor(s: AppState, date: string): DayLog { return s.logs[date] ?? EMPTY; }
