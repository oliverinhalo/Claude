import { addDays, diffDays, weekday } from './dates';

export interface Entry {
  id: string;
  date: string;
  words: number;
}

export interface Plan {
  title: string;
  target: number;
  /** Words already written before the plan started. */
  baseline: number;
  start: string;
  deadline: string;
  /** Weekdays with no writing, 0 = Sunday. */
  rest: number[];
  log: Entry[];
}

export type Phase = 'upcoming' | 'active' | 'rest' | 'overdue' | 'finished';

export interface Pace {
  phase: Phase;
  written: number;
  remaining: number;
  todayWritten: number;
  /** Words the plan asks of today (or of the next writing day when resting). */
  quota: number;
  leftToday: number;
  /** Writing days from today (or next writing day) through the deadline, inclusive. */
  daysLeft: number;
  nextWritingDay: string | null;
  /** Positive = ahead of an even plan, negative = behind. */
  aheadBy: number;
  projectedFinish: string | null;
}

export function isRest(plan: Pick<Plan, 'rest'>, date: string): boolean {
  return plan.rest.includes(weekday(date));
}

/** Writing days in [from, to], inclusive. */
export function writingDays(plan: Pick<Plan, 'rest'>, from: string, to: string): number {
  const span = diffDays(from, to);
  let n = 0;
  for (let i = 0; i <= span; i++) if (!isRest(plan, addDays(from, i))) n++;
  return n;
}

export function dayTotal(plan: Plan, date: string): number {
  return plan.log.filter((e) => e.date === date).reduce((s, e) => s + e.words, 0);
}

export function totalWritten(plan: Plan): number {
  return plan.baseline + plan.log.reduce((s, e) => s + e.words, 0);
}

function nextWriting(plan: Plan, from: string): string | null {
  for (let i = 0; i <= 7; i++) {
    const d = addDays(from, i);
    if (diffDays(d, plan.deadline) < 0) return null;
    if (!isRest(plan, d)) return d;
  }
  return null;
}

export function computePace(plan: Plan, today: string): Pace {
  const written = totalWritten(plan);
  const remaining = Math.max(0, plan.target - written);
  const todayWritten = dayTotal(plan, today);
  const before = written - todayWritten;
  const base = {
    written,
    remaining,
    todayWritten,
    aheadBy: 0,
    projectedFinish: null as string | null,
  };

  if (remaining === 0) {
    return {
      ...base,
      phase: 'finished',
      quota: 0,
      leftToday: 0,
      daysLeft: 0,
      nextWritingDay: null,
    };
  }
  if (diffDays(today, plan.start) > 0) {
    const first = nextWriting(plan, plan.start);
    const daysLeft = first ? writingDays(plan, first, plan.deadline) : 0;
    const quota =
      daysLeft > 0 ? Math.ceil((plan.target - plan.baseline) / daysLeft) : remaining;
    return { ...base, phase: 'upcoming', quota, leftToday: 0, daysLeft, nextWritingDay: first };
  }
  if (diffDays(today, plan.deadline) < 0) {
    return {
      ...base,
      phase: 'overdue',
      quota: remaining,
      leftToday: remaining,
      daysLeft: 0,
      nextWritingDay: null,
    };
  }

  const aheadBy = written - expectedByEndOfYesterday(plan, today);
  const projectedFinish = project(plan, today, remaining);

  if (isRest(plan, today) && todayWritten === 0) {
    const next = nextWriting(plan, today);
    const daysLeft = next ? writingDays(plan, next, plan.deadline) : 0;
    const quota = daysLeft > 0 ? Math.ceil(remaining / daysLeft) : remaining;
    return {
      ...base,
      aheadBy,
      projectedFinish,
      phase: 'rest',
      quota,
      leftToday: 0,
      daysLeft,
      nextWritingDay: next,
    };
  }

  const daysLeft = Math.max(1, writingDays(plan, today, plan.deadline));
  const quota = Math.max(0, Math.ceil((plan.target - before) / daysLeft));
  return {
    ...base,
    aheadBy,
    projectedFinish,
    phase: 'active',
    quota,
    leftToday: Math.max(0, quota - todayWritten),
    daysLeft,
    nextWritingDay: today,
  };
}

/** Words an even plan expects to have been written before today begins. */
function expectedByEndOfYesterday(plan: Plan, today: string): number {
  const total = writingDays(plan, plan.start, plan.deadline);
  if (total === 0 || diffDays(plan.start, today) <= 0) return plan.baseline;
  const elapsed = writingDays(plan, plan.start, addDays(today, -1));
  return plan.baseline + ((plan.target - plan.baseline) * elapsed) / total;
}

/**
 * Finish date if the writer keeps their average over the last 14 days.
 * Null when there is too little history (nothing logged) or it is beyond ten years.
 */
function project(plan: Plan, today: string, remaining: number): string | null {
  const from = addDays(today, -13) < plan.start ? plan.start : addDays(today, -13);
  const days = writingDays(plan, from, today);
  const recent = plan.log
    .filter((e) => diffDays(from, e.date) >= 0 && diffDays(e.date, today) >= 0)
    .reduce((s, e) => s + e.words, 0);
  if (days === 0 || recent <= 0) return null;
  const avg = recent / days;
  let left = remaining;
  for (let i = 1; i <= 3650; i++) {
    const d = addDays(today, i);
    if (isRest(plan, d)) continue;
    left -= avg;
    if (left <= 0) return d;
  }
  return null;
}

export interface Validation {
  ok: boolean;
  errors: Partial<Record<'title' | 'target' | 'baseline' | 'deadline', string>>;
}

export const MAX_WORDS = 10_000_000;

export function validateSetup(input: {
  title: string;
  target: number;
  baseline: number;
  start: string;
  deadline: string;
  rest: number[];
}): Validation {
  const errors: Validation['errors'] = {};
  if (!Number.isInteger(input.target) || input.target <= 0)
    errors.target = 'Enter a target above zero.';
  else if (input.target > MAX_WORDS)
    errors.target = 'That is over ten million words. Try a smaller target.';
  if (!Number.isInteger(input.baseline) || input.baseline < 0)
    errors.baseline = 'Words already written can be zero, not negative.';
  else if (!errors.target && input.baseline >= input.target)
    errors.baseline = 'You have already reached the target. Raise the target.';
  if (diffDays(input.start, input.deadline) < 0)
    errors.deadline = 'The deadline is before the start date.';
  else if (input.rest.length >= 7 || writingDays(input, input.start, input.deadline) === 0)
    errors.deadline =
      'No writing days fall before the deadline. Remove a rest day or move the deadline.';
  if (input.title.length > 120) errors.title = 'Keep the title under 120 characters.';
  return { ok: Object.keys(errors).length === 0, errors };
}
