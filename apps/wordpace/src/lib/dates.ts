/** Calendar days as local `YYYY-MM-DD` strings. No times, no zones, no DST traps. */

const RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function isISODate(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  if (!RE.test(value)) return false;
  return toISO(parse(value)) === value;
}

function toISO(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function parse(iso: string): Date {
  const [y = 1970, m = 1, d = 1] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function todayISO(now: Date = new Date()): string {
  const y = now.getFullYear();
  const mo = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${mo}-${d}`;
}

export function addDays(iso: string, n: number): string {
  const d = parse(iso);
  d.setUTCDate(d.getUTCDate() + n);
  return toISO(d);
}

/** 0 = Sunday … 6 = Saturday. */
export function weekday(iso: string): number {
  return parse(iso).getUTCDay();
}

export function diffDays(from: string, to: string): number {
  return Math.round((parse(to).getTime() - parse(from).getTime()) / 86_400_000);
}

export function formatDate(iso: string, opts: Intl.DateTimeFormatOptions = {}): string {
  return new Intl.DateTimeFormat(undefined, {
    timeZone: 'UTC',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    ...opts,
  }).format(parse(iso));
}

/** Strict whole-number parser: "1,500" and "1500" yes; "1,5", "1e3", "12.5", "" no. */
export function parseWords(input: string): number | null {
  const t = input.trim();
  if (!/^-?(\d{1,3}(,\d{3})+|\d+)$/.test(t)) return null;
  const n = Number(t.replace(/,/g, ''));
  return Number.isSafeInteger(n) ? n : null;
}
