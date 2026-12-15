import { describe, expect, it } from 'vitest';
import {
  buildLedger,
  debtMinutes,
  formatDelta,
  formatDuration,
  parseDuration,
  recovery,
  toCsv,
  weekAverage,
} from './debt';

const TODAY = '2026-12-15';
const H = 60;

describe('parseDuration', () => {
  it.each([
    ['6h30', 390],
    ['6h 30m', 390],
    ['6:30', 390],
    ['6.5', 390],
    ['6,5', 390],
    ['390', 390],
    ['7h', 420],
    ['7', 420],
    ['45m', 45],
    [' 8H ', 480],
  ])('accepts %s', (input, expected) => {
    expect(parseDuration(input)).toBe(expected);
  });

  it.each([
    '',
    '   ',
    '0',
    '-3',
    'abc',
    '1,5,3',
    '17h',
    '1000',
    '6h75x',
    '6:5',
    '6:75',
    '6h70',
  ])('rejects %j', (input) => {
    expect(parseDuration(input)).toBeNull();
  });
});

describe('debt', () => {
  it('walks nights oldest to newest with a running balance', () => {
    const nights = { '2026-12-13': 6 * H, '2026-12-14': 7 * H, '2026-12-15': 9 * H };
    const rows = buildLedger(nights, 8 * H, TODAY).filter((r) => r.slept !== null);
    expect(rows.map((r) => r.balance)).toEqual([2 * H, 3 * H, 2 * H]);
    expect(debtMinutes(nights, 8 * H, TODAY)).toBe(2 * H);
  });

  it('never goes negative when oversleeping', () => {
    const nights = { '2026-12-14': 7 * H, '2026-12-15': 12 * H };
    expect(debtMinutes(nights, 8 * H, TODAY)).toBe(0);
  });

  it('does not charge for unlogged days', () => {
    expect(debtMinutes({ '2026-12-10': 8 * H }, 8 * H, TODAY)).toBe(0);
    expect(debtMinutes({}, 8 * H, TODAY)).toBe(0);
  });

  it('ignores nights older than 14 days', () => {
    expect(debtMinutes({ '2026-11-30': 2 * H }, 8 * H, TODAY)).toBe(0);
    const first = buildLedger({ '2026-12-02': 4 * H }, 8 * H, TODAY)[0];
    expect(first?.date).toBe('2026-12-02');
    expect(first?.balance).toBe(4 * H);
    expect(buildLedger({}, 8 * H, TODAY)).toHaveLength(14);
  });

  it('computes recovery from the extra sleep per night', () => {
    expect(recovery(3 * H, H, TODAY)).toEqual({ nights: 3, date: '2026-12-18' });
    expect(recovery(3 * H + 1, H, TODAY)?.nights).toBe(4);
    expect(recovery(0, H, TODAY)).toBeNull();
  });

  it('crosses month and year boundaries', () => {
    expect(recovery(2 * H, H, '2026-12-31')?.date).toBe('2027-01-02');
  });

  it('averages the last 7 days over logged nights only', () => {
    const nights = { '2026-12-15': 6 * H, '2026-12-14': 8 * H, '2026-12-01': 1 * H };
    expect(weekAverage(nights, TODAY)).toBe(7 * H);
    expect(weekAverage({}, TODAY)).toBeNull();
  });
});

describe('formatting', () => {
  it('formats durations and deltas', () => {
    expect(formatDuration(390)).toBe('6h 30m');
    expect(formatDuration(45)).toBe('45m');
    expect(formatDuration(480)).toBe('8h');
    expect(formatDelta(-60)).toBe('−1h');
    expect(formatDelta(90)).toBe('+1h 30m');
    expect(formatDelta(0)).toBe('0m');
  });

  it('exports CSV oldest first', () => {
    expect(toCsv({ '2026-12-15': 450, '2026-12-14': 360 })).toBe(
      'date,minutes,hours\n2026-12-14,360,6.00\n2026-12-15,450,7.50\n',
    );
    expect(toCsv({})).toBe('date,minutes,hours\n');
  });
});
