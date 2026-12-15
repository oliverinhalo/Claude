import { createStore } from './storage';
import { isDateKey, addDays } from './dates';
import { MAX_NIGHT_MIN, type Nights } from './debt';

export interface LedgerState {
  needMin: number;
  extraMin: number;
  nights: Nights;
  /** True while the nights are the seeded example, so the UI can say so. */
  example: boolean;
}

export const DEFAULT_STATE: LedgerState = {
  needMin: 8 * 60,
  extraMin: 60,
  nights: {},
  example: false,
};

export const NEED_RANGE = { min: 4 * 60, max: 12 * 60, step: 30 } as const;
export const EXTRA_RANGE = { min: 15, max: 180, step: 15 } as const;

const inRange = (n: unknown, min: number, max: number): n is number =>
  typeof n === 'number' && Number.isInteger(n) && n >= min && n <= max;

export function isLedgerState(value: unknown): value is LedgerState {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  if (!inRange(v.needMin, NEED_RANGE.min, NEED_RANGE.max)) return false;
  if (!inRange(v.extraMin, EXTRA_RANGE.min, EXTRA_RANGE.max)) return false;
  if (typeof v.example !== 'boolean') return false;
  const nights = v.nights;
  if (typeof nights !== 'object' || nights === null || Array.isArray(nights)) return false;
  return Object.entries(nights).every(([k, m]) => isDateKey(k) && inRange(m, 1, MAX_NIGHT_MIN));
}

export const store = createStore<LedgerState>({
  key: 'sleep-ledger:state',
  version: 1,
  fallback: DEFAULT_STATE,
  validate: isLedgerState,
});

/** A believable run of broken nights ending today, so the first screen shows what the app does. */
export function exampleNights(today: string): Nights {
  const minutes = [405, 360, 330, 450, 345, 300, 540, 390, 375];
  const out: Nights = {};
  minutes.forEach((m, i) => {
    out[addDays(today, i - (minutes.length - 1))] = m;
  });
  return out;
}
