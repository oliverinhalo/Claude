import { createStore } from './storage';
import { isISODate } from './dates';
import type { Entry, Plan } from './pace';

export interface State {
  plan: Plan | null;
}

const isEntry = (v: unknown): v is Entry => {
  if (typeof v !== 'object' || v === null) return false;
  const e = v as Record<string, unknown>;
  return (
    typeof e.id === 'string' &&
    isISODate(e.date) &&
    typeof e.words === 'number' &&
    Number.isFinite(e.words) &&
    Math.abs(e.words) <= 10_000_000
  );
};

export const isPlan = (v: unknown): v is Plan => {
  if (typeof v !== 'object' || v === null) return false;
  const p = v as Record<string, unknown>;
  return (
    typeof p.title === 'string' &&
    typeof p.target === 'number' &&
    Number.isInteger(p.target) &&
    p.target > 0 &&
    typeof p.baseline === 'number' &&
    p.baseline >= 0 &&
    isISODate(p.start) &&
    isISODate(p.deadline) &&
    Array.isArray(p.rest) &&
    p.rest.every((d) => Number.isInteger(d) && d >= 0 && d <= 6) &&
    Array.isArray(p.log) &&
    p.log.every(isEntry)
  );
};

export const isState = (v: unknown): v is State =>
  typeof v === 'object' &&
  v !== null &&
  (v as State).plan !== undefined &&
  ((v as State).plan === null || isPlan((v as State).plan));

export const store = createStore<State>({
  key: 'wordpace:state',
  version: 1,
  fallback: { plan: null },
  validate: isState,
});

let counter = 0;
export function newId(): string {
  counter += 1;
  return `${Date.now().toString(36)}-${counter}`;
}

/** Add words for a date. The day total is clamped at zero so a correction cannot go negative. */
export function addWords(plan: Plan, date: string, words: number): Plan {
  const current = plan.log.filter((e) => e.date === date).reduce((s, e) => s + e.words, 0);
  const applied = Math.max(words, -current);
  if (applied === 0) return plan;
  return { ...plan, log: [...plan.log, { id: newId(), date, words: applied }] };
}

export function undoLast(plan: Plan): Plan {
  return { ...plan, log: plan.log.slice(0, -1) };
}
