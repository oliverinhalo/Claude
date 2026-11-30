import type { Cue } from './subtitles';

/** Every fix is the same thing: t' = factor * t + offset. */
export interface LinearMap {
  factor: number;
  offset: number;
}

export type MapResult = { ok: true; map: LinearMap } | { ok: false; error: string };

export const IDENTITY: LinearMap = { factor: 1, offset: 0 };

export function shiftMap(offsetMs: number): LinearMap {
  return { factor: 1, offset: offsetMs };
}

export function fpsMap(from: number, to: number): MapResult {
  if (!(from > 0) || !(to > 0))
    return { ok: false, error: 'Frame rates must be positive numbers.' };
  return { ok: true, map: { factor: from / to, offset: 0 } };
}

/** Two anchors: the file's time of a line → when it really appears. */
export function twoPointMap(a: [number, number], b: [number, number]): MapResult {
  if (a[0] === b[0]) {
    return { ok: false, error: 'Pick two different lines — they start at the same time.' };
  }
  if (a[1] === b[1]) {
    return {
      ok: false,
      error: 'Both lines are set to the same time — they need different times.',
    };
  }
  if ((b[0] - a[0]) * (b[1] - a[1]) <= 0) {
    return {
      ok: false,
      error: 'The two lines would end up in the opposite order. Check the times.',
    };
  }
  const factor = (b[1] - a[1]) / (b[0] - a[0]);
  return { ok: true, map: { factor, offset: a[1] - factor * a[0] } };
}

export interface Applied {
  cues: Cue[];
  clamped: number;
  dropped: number;
}

export function applyMap(cues: Cue[], map: LinearMap): Applied {
  const out: Cue[] = [];
  let clamped = 0;
  let dropped = 0;
  for (const c of cues) {
    const start = Math.round(c.start * map.factor + map.offset);
    const end = Math.round(c.end * map.factor + map.offset);
    if (end <= 0) {
      dropped++;
      continue;
    }
    if (start < 0) clamped++;
    out.push({ ...c, start: Math.max(0, start), end });
  }
  return { cues: out, clamped, dropped };
}

export const COMMON_FPS = [23.976, 24, 25, 29.97, 30] as const;
