import { useSyncExternalStore } from 'react';
import type { Exercise, Mode } from '../data/types';

/**
 * Everything the user customises or logs lives in the browser's localStorage,
 * so it stays on this device and works without an account.
 */

/** Personal overrides for one exercise. Missing fields fall back to the defaults. */
export type ExercisePref = {
  /** Reps, or seconds for hold/time exercises. */
  amount?: number;
  /** Sets per routine. */
  sets?: number;
  /** Added weight in kg (vest, belt, dumbbells…). */
  weight?: number;
};

export type Prefs = Record<string, ExercisePref>;

export type LogEntry = {
  id: string;
  /** ISO timestamp. */
  at: string;
  exerciseId: string;
  routineId?: string;
  mode: Mode;
  /** Reps done, or seconds held. */
  amount: number;
  /** Added weight in kg. */
  weight?: number;
  side?: 'right' | 'left';
};

const PREFS_KEY = 'workout.prefs.v1';
const LOG_KEY = 'workout.log.v1';

function read<T>(key: string, fallback: T): T {
  try {
    const raw = globalThis.localStorage?.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function createStore<T>(key: string, fallback: T) {
  let value = read(key, fallback);
  const listeners = new Set<() => void>();
  const emit = () => listeners.forEach((l) => l());

  // Keep several open tabs in sync.
  globalThis.addEventListener?.('storage', (e: StorageEvent) => {
    if (e.key === key) {
      value = read(key, fallback);
      emit();
    }
  });

  return {
    get: () => value,
    set(next: T) {
      value = next;
      try {
        globalThis.localStorage?.setItem(key, JSON.stringify(next));
      } catch {
        /* storage full or unavailable: keep the value in memory */
      }
      emit();
    },
    subscribe(l: () => void) {
      listeners.add(l);
      return () => listeners.delete(l);
    },
  };
}

const prefsStore = createStore<Prefs>(PREFS_KEY, {});
const logStore = createStore<LogEntry[]>(LOG_KEY, []);

export const usePrefs = () => useSyncExternalStore(prefsStore.subscribe, prefsStore.get, prefsStore.get);
export const useLog = () => useSyncExternalStore(logStore.subscribe, logStore.get, logStore.get);
export const getPrefs = () => prefsStore.get();

/** Set or clear (with `undefined`) fields of one exercise's preferences. */
export function setPref(exerciseId: string, patch: ExercisePref) {
  const merged: ExercisePref = { ...prefsStore.get()[exerciseId], ...patch };
  for (const k of Object.keys(merged) as (keyof ExercisePref)[]) if (merged[k] === undefined) delete merged[k];
  const next = { ...prefsStore.get() };
  if (Object.keys(merged).length) next[exerciseId] = merged;
  else delete next[exerciseId];
  prefsStore.set(next);
}

export function resetPref(exerciseId: string) {
  const next = { ...prefsStore.get() };
  delete next[exerciseId];
  prefsStore.set(next);
}

/** Insert entries, replacing any with the same id (e.g. a set redone after going back). */
export function upsertEntries(log: LogEntry[], entries: LogEntry[]): LogEntry[] {
  const ids = new Set(entries.map((e) => e.id));
  return [...log.filter((e) => !ids.has(e.id)), ...entries].sort((a, b) => a.at.localeCompare(b.at));
}

export function saveLogEntries(entries: LogEntry[]) {
  if (entries.length) logStore.set(upsertEntries(logStore.get(), entries));
}

export function deleteLogEntry(id: string) {
  logStore.set(logStore.get().filter((e) => e.id !== id));
}

export function clearLog() {
  logStore.set([]);
}

export function newId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/** The amount a user aims for: their own target, else the routine's, else the exercise default. */
export function targetAmount(exercise: Exercise, prefs: Prefs, routineAmount?: number): number {
  return prefs[exercise.id]?.amount ?? routineAmount ?? exercise.amount;
}

/** Best entry for an exercise: most added weight first, then the highest reps or seconds. */
export function bestEntry(entries: LogEntry[]): LogEntry | undefined {
  return entries.reduce<LogEntry | undefined>((best, e) => {
    if (!best) return e;
    const [bw, ew] = [best.weight ?? 0, e.weight ?? 0];
    return ew > bw || (ew === bw && e.amount > best.amount) ? e : best;
  }, undefined);
}
