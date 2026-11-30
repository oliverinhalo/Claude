import { createStore } from './storage';

export type Mode = 'shift' | 'sync' | 'fps';
export interface Prefs {
  mode: Mode;
  shift: string;
  fpsFrom: number;
  fpsTo: number;
}

export const DEFAULT_PREFS: Prefs = { mode: 'shift', shift: '-3', fpsFrom: 23.976, fpsTo: 25 };

const isPrefs = (v: unknown): v is Prefs => {
  if (typeof v !== 'object' || v === null) return false;
  const p = v as Record<string, unknown>;
  return (
    (p.mode === 'shift' || p.mode === 'sync' || p.mode === 'fps') &&
    typeof p.shift === 'string' &&
    p.shift.length < 40 &&
    typeof p.fpsFrom === 'number' &&
    p.fpsFrom > 0 &&
    typeof p.fpsTo === 'number' &&
    p.fpsTo > 0
  );
};

export const prefsStore = createStore<Prefs>({
  key: 'retime:state',
  version: 1,
  fallback: DEFAULT_PREFS,
  validate: isPrefs,
});
