/** Timecode formatting and forgiving parsing. All times are integer milliseconds. */

const pad = (n: number, w = 2) => String(n).padStart(w, '0');

export function formatTimecode(ms: number, sep: ',' | '.' = ','): string {
  const t = Math.max(0, Math.round(ms));
  const h = Math.floor(t / 3_600_000);
  const m = Math.floor((t % 3_600_000) / 60_000);
  const s = Math.floor((t % 60_000) / 1000);
  return `${pad(h)}:${pad(m)}:${pad(s)}${sep}${pad(t % 1000, 3)}`;
}

/** Parse a strict subtitle timecode: hh:mm:ss,mmm | hh:mm:ss.mmm | mm:ss.mmm. */
export function parseCueTime(raw: string): number | null {
  const m = /^(?:(\d+):)?(\d{1,2}):(\d{1,2})[,.](\d{1,3})$/.exec(raw.trim());
  if (!m) return null;
  const ms = Number((m[4] ?? '0').padEnd(3, '0'));
  return Number(m[1] ?? 0) * 3_600_000 + Number(m[2]) * 60_000 + Number(m[3]) * 1000 + ms;
}

/**
 * Parse something a person typed: "+1.5", "-2s", "1500ms", "1:02:03,500", "-0:00:02.5".
 * Bare numbers are seconds. Returns null when it is not a time.
 */
export function parseHuman(raw: string): number | null {
  const s = raw.trim().toLowerCase().replace(/\s+/g, '');
  if (!s) return null;
  const sign = s.startsWith('-') ? -1 : 1;
  const body = s.replace(/^[+-]/, '');
  // A comma is a decimal separator for many locales ("1,5" = 1.5 s) and for SRT ("0:02,500").
  if (/^\d+,\d+(ms|s)?$/.test(body))
    return parseHuman(`${sign < 0 ? '-' : ''}${body.replace(',', '.')}`);
  if (/^\d+(\.\d+)?ms$/.test(body)) return sign * Math.round(parseFloat(body));
  if (/^\d+(\.\d+)?s?$/.test(body)) return sign * Math.round(parseFloat(body) * 1000);
  if (body.includes(':')) {
    const parts = body.replace(',', '.').split(':');
    if (parts.length > 3 || parts.some((p) => !/^\d+(\.\d+)?$/.test(p))) return null;
    const nums = parts.map(Number);
    let total = 0;
    for (const n of nums) total = total * 60 + n;
    return sign * Math.round(total * 1000);
  }
  return null;
}

/** "+1.500 s" style signed label for summaries. */
export function formatOffset(ms: number): string {
  const sign = ms < 0 ? '−' : '+';
  return `${sign}${(Math.abs(ms) / 1000).toFixed(3)} s`;
}
