import { describe, expect, it } from 'vitest';
import { computePace, validateSetup, writingDays, type Plan } from './pace';
import { addWords, isState, undoLast } from './plan';
import { addDays, diffDays, isISODate, weekday } from './dates';

const base = (over: Partial<Plan> = {}): Plan => ({
  title: 'Novel',
  target: 50000,
  baseline: 0,
  start: '2026-11-01',
  deadline: '2026-11-30',
  rest: [],
  log: [],
  ...over,
});

describe('dates', () => {
  it('validates real calendar days only', () => {
    expect(isISODate('2026-02-29')).toBe(false);
    expect(isISODate('2028-02-29')).toBe(true);
    expect(isISODate('nope')).toBe(false);
  });
  it('adds days across month ends and DST', () => {
    expect(addDays('2026-01-31', 1)).toBe('2026-02-01');
    expect(addDays('2026-03-29', 1)).toBe('2026-03-30');
    expect(diffDays('2026-11-01', '2026-11-30')).toBe(29);
    expect(weekday('2026-11-01')).toBe(0);
  });
});

describe('computePace', () => {
  it('gives ceil(target / days) on day one', () => {
    const p = computePace(base(), '2026-11-01');
    expect(p.phase).toBe('active');
    expect(p.quota).toBe(1667);
    expect(p.leftToday).toBe(1667);
    expect(p.daysLeft).toBe(30);
  });
  it('raises tomorrow when today was skipped', () => {
    const p = computePace(base(), '2026-11-02');
    expect(p.quota).toBe(Math.ceil(50000 / 29));
    expect(p.aheadBy).toBeLessThan(0);
  });
  it('lowers tomorrow when ahead', () => {
    const plan = addWords(base(), '2026-11-01', 5000);
    expect(computePace(plan, '2026-11-02').quota).toBe(Math.ceil(45000 / 29));
    expect(computePace(plan, '2026-11-02').aheadBy).toBeGreaterThan(0);
  });
  it("keeps today's quota fixed while writing today", () => {
    const plan = addWords(base(), '2026-11-01', 1000);
    const p = computePace(plan, '2026-11-01');
    expect(p.quota).toBe(1667);
    expect(p.leftToday).toBe(667);
  });
  it('reads done once quota is met', () => {
    const p = computePace(addWords(base(), '2026-11-01', 1667), '2026-11-01');
    expect(p.leftToday).toBe(0);
  });
  it('excludes rest days from the count', () => {
    const plan = base({ rest: [0] });
    expect(writingDays(plan, '2026-11-01', '2026-11-30')).toBe(25);
    const p = computePace(plan, '2026-11-01');
    expect(p.phase).toBe('rest');
    expect(p.nextWritingDay).toBe('2026-11-02');
    expect(p.quota).toBe(Math.ceil(50000 / 25));
    expect(p.leftToday).toBe(0);
  });
  it('is overdue after the deadline with words left', () => {
    const p = computePace(addWords(base(), '2026-11-10', 100), '2026-12-02');
    expect(p.phase).toBe('overdue');
    expect(p.remaining).toBe(49900);
  });
  it('is finished at the target, including baseline', () => {
    expect(computePace(base({ baseline: 50000 }), '2026-11-05').phase).toBe('finished');
  });
  it('is upcoming before the start', () => {
    expect(computePace(base(), '2026-10-20').phase).toBe('upcoming');
  });
  it('projects a finish date from recent pace', () => {
    const plan = addWords(base(), '2026-11-01', 2000);
    const p = computePace(plan, '2026-11-01');
    expect(p.projectedFinish).toBe('2026-11-25');
  });
  it('has no projection with nothing logged', () => {
    expect(computePace(base(), '2026-11-03').projectedFinish).toBeNull();
  });
});

describe('log editing', () => {
  it('never lets a day total drop below zero', () => {
    let plan = addWords(base(), '2026-11-01', 300);
    plan = addWords(plan, '2026-11-01', -1000);
    expect(plan.log.reduce((s, e) => s + e.words, 0)).toBe(0);
    expect(addWords(base(), '2026-11-01', -5).log).toHaveLength(0);
  });
  it('undoes only the latest entry', () => {
    let plan = addWords(base(), '2026-11-01', 300);
    plan = addWords(plan, '2026-11-01', 200);
    expect(undoLast(plan).log.map((e) => e.words)).toEqual([300]);
  });
});

describe('validation', () => {
  const ok = {
    title: '',
    target: 1000,
    baseline: 0,
    start: '2026-11-01',
    deadline: '2026-11-10',
    rest: [],
  };
  it('accepts a sane plan', () => expect(validateSetup(ok).ok).toBe(true));
  it('rejects bad targets and dates', () => {
    expect(validateSetup({ ...ok, target: 0 }).errors.target).toBeTruthy();
    expect(validateSetup({ ...ok, target: 20_000_000 }).errors.target).toBeTruthy();
    expect(validateSetup({ ...ok, deadline: '2026-10-01' }).errors.deadline).toBeTruthy();
    expect(validateSetup({ ...ok, baseline: 1000 }).errors.baseline).toBeTruthy();
    expect(validateSetup({ ...ok, rest: [0, 1, 2, 3, 4, 5, 6] }).ok).toBe(false);
  });
});

describe('stored state validation', () => {
  it('rejects malformed plans', () => {
    expect(isState({ plan: null })).toBe(true);
    expect(isState({ plan: { ...base(), target: -1 } })).toBe(false);
    expect(isState({ plan: { ...base(), log: [{ id: 1 }] } })).toBe(false);
    expect(isState({ plan: base() })).toBe(true);
  });
});

import { parseWords } from './dates';
describe('parseWords', () => {
  it('accepts plain and grouped integers', () => {
    expect(parseWords('1500')).toBe(1500);
    expect(parseWords(' 1,500 ')).toBe(1500);
    expect(parseWords('-50')).toBe(-50);
  });
  it('rejects ambiguous or non-integer input', () => {
    for (const bad of ['1,5', '1e3', '12.5', '', 'abc', '50000,5'])
      expect(parseWords(bad)).toBeNull();
  });
});
