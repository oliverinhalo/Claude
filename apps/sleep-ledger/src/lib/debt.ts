import { addDays } from './dates';

export const WINDOW_DAYS = 14;
export const MAX_NIGHT_MIN = 16 * 60;

export type Nights = Record<string, number>;

export interface LedgerRow {
  date: string;
  /** Minutes slept, or null when the night was not logged. */
  slept: number | null;
  /** need - slept for logged nights (positive = short). */
  shortBy: number | null;
  /** Running debt after this night. */
  balance: number;
}

/** The dates in the window, oldest first, ending today. */
export function windowDates(today: string): string[] {
  return Array.from({ length: WINDOW_DAYS }, (_, i) => addDays(today, i - (WINDOW_DAYS - 1)));
}

/**
 * Walk the window oldest to newest. Unlogged days are skipped, never assumed.
 * Oversleeping repays debt but cannot create credit: sleep cannot be banked.
 */
export function buildLedger(nights: Nights, needMin: number, today: string): LedgerRow[] {
  let balance = 0;
  return windowDates(today).map((date) => {
    const slept = nights[date];
    if (slept === undefined) return { date, slept: null, shortBy: null, balance };
    balance = Math.max(0, balance + needMin - slept);
    return { date, slept, shortBy: needMin - slept, balance };
  });
}

export function debtMinutes(nights: Nights, needMin: number, today: string): number {
  const rows = buildLedger(nights, needMin, today);
  return rows[rows.length - 1]?.balance ?? 0;
}

export interface Recovery {
  nights: number;
  /** Wake date of the night that clears the debt. */
  date: string;
}

/** Earliest night the debt is cleared if `extraMin` more sleep is managed every night from tonight. */
export function recovery(debt: number, extraMin: number, today: string): Recovery | null {
  if (debt <= 0) return null;
  const nights = Math.ceil(debt / Math.max(1, extraMin));
  return { nights, date: addDays(today, nights) };
}

/** Average minutes over logged nights in the last 7 days, or null when none. */
export function weekAverage(nights: Nights, today: string): number | null {
  const days = windowDates(today).slice(-7);
  const values = days.flatMap((d) => (nights[d] === undefined ? [] : [nights[d]]));
  if (values.length === 0) return null;
  return Math.round(values.reduce((a, b) => a + b, 0) / values.length);
}

/** "6h 30m", "45m", "8h". */
export function formatDuration(min: number): string {
  const m = Math.round(Math.abs(min));
  const h = Math.floor(m / 60);
  const r = m % 60;
  if (h === 0) return `${r}m`;
  return r === 0 ? `${h}h` : `${h}h ${r}m`;
}

/** Signed difference: "+1h", "−30m", "0m". */
export function formatDelta(min: number): string {
  if (min === 0) return '0m';
  return `${min > 0 ? '+' : '−'}${formatDuration(min)}`;
}

/**
 * Parse what a tired person types: "6h30", "6h 30m", "6:30", "6.5", "6,5", "390", "7h", "45m".
 * Returns minutes, or null when the text is not a usable duration.
 */
export function parseDuration(text: string): number | null {
  const t = text.trim().toLowerCase().replace(/\s+/g, '');
  if (t === '') return null;
  let minutes: number | null = null;

  let m = /^(\d{1,2})h(?:(\d{1,2})m?)?$/.exec(t);
  if (m) minutes = Number(m[1]) * 60 + Number(m[2] ?? 0);
  else if ((m = /^(\d{1,2}):(\d{2})$/.exec(t))) minutes = Number(m[1]) * 60 + Number(m[2]);
  // Minutes past 59 ("6:75", "6h70") are a typo, not a duration.
  if (m && m[2] !== undefined && /[h:]/.test(t) && Number(m[2]) > 59) return null;
  else if ((m = /^(\d{1,3})m(?:in|ins)?$/.exec(t))) minutes = Number(m[1]);
  else if ((m = /^(\d{1,2})[.,](\d{1,2})$/.exec(t))) {
    minutes = Math.round(Number(`${m[1]}.${m[2]}`) * 60);
  } else if ((m = /^(\d{1,3})$/.exec(t))) {
    const n = Number(m[1]);
    // A bare number up to 16 is hours ("7"); anything larger is minutes ("390").
    minutes = n <= 16 ? n * 60 : n;
  }

  if (minutes === null || !Number.isFinite(minutes)) return null;
  if (minutes < 1 || minutes > MAX_NIGHT_MIN) return null;
  return minutes;
}

export function toCsv(nights: Nights): string {
  const rows = Object.keys(nights)
    .sort()
    .map((d) => `${d},${nights[d]},${((nights[d] ?? 0) / 60).toFixed(2)}`);
  return ['date,minutes,hours', ...rows].join('\n') + '\n';
}
