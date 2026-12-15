import { describe, expect, it } from 'vitest';
import { DEFAULT_STATE, exampleNights, isLedgerState } from './state';
import { debtMinutes } from './debt';

describe('isLedgerState', () => {
  it('accepts the default and a populated state', () => {
    expect(isLedgerState(DEFAULT_STATE)).toBe(true);
    expect(isLedgerState({ ...DEFAULT_STATE, nights: { '2026-12-15': 400 } })).toBe(true);
  });

  it.each([
    ['null', null],
    ['array nights', { ...DEFAULT_STATE, nights: [] }],
    ['bad date key', { ...DEFAULT_STATE, nights: { tomorrow: 400 } }],
    ['impossible date', { ...DEFAULT_STATE, nights: { '2026-02-31': 400 } }],
    ['zero minutes', { ...DEFAULT_STATE, nights: { '2026-12-15': 0 } }],
    ['string minutes', { ...DEFAULT_STATE, nights: { '2026-12-15': '400' } }],
    ['need out of range', { ...DEFAULT_STATE, needMin: 30 }],
    ['fractional extra', { ...DEFAULT_STATE, extraMin: 20.5 }],
    ['missing example flag', { needMin: 480, extraMin: 60, nights: {} }],
  ])('rejects %s', (_name, value) => {
    expect(isLedgerState(value)).toBe(false);
  });
});

describe('exampleNights', () => {
  it('ends today and leaves a visible debt at 8h need', () => {
    const nights = exampleNights('2026-12-15');
    expect(nights['2026-12-15']).toBeDefined();
    expect(debtMinutes(nights, 480, '2026-12-15')).toBeGreaterThan(120);
  });
});
