import { EXTRA_RANGE, NEED_RANGE } from '../lib/state';
import { formatDuration } from '../lib/debt';

interface Props {
  needMin: number;
  extraMin: number;
  onNeed: (m: number) => void;
  onExtra: (m: number) => void;
}

const range = (min: number, max: number, step: number) =>
  Array.from({ length: Math.floor((max - min) / step) + 1 }, (_, i) => min + i * step);

const selectClass =
  'mt-1 min-h-11 w-full rounded-[var(--radius)] border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-[var(--text)]';

export function Assumptions({ needMin, extraMin, onNeed, onExtra }: Props) {
  return (
    <section aria-labelledby="assume-heading">
      <h2 id="assume-heading" className="text-[length:var(--t-lg)] font-semibold">
        Your assumptions
      </h2>
      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="need" className="block text-sm font-medium">
            Sleep you need per night
          </label>
          <select
            id="need"
            value={needMin}
            onChange={(e) => onNeed(Number(e.target.value))}
            className={`${selectClass} tnum`}
          >
            {range(NEED_RANGE.min, NEED_RANGE.max, NEED_RANGE.step).map((m) => (
              <option key={m} value={m}>
                {formatDuration(m)}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="extra" className="block text-sm font-medium">
            Extra sleep you can manage per night
          </label>
          <select
            id="extra"
            value={extraMin}
            onChange={(e) => onExtra(Number(e.target.value))}
            className={`${selectClass} tnum`}
          >
            {range(EXTRA_RANGE.min, EXTRA_RANGE.max, EXTRA_RANGE.step).map((m) => (
              <option key={m} value={m}>
                {formatDuration(m)}
              </option>
            ))}
          </select>
        </div>
      </div>
      <p className="mt-3 max-w-prose text-[length:var(--t-sm)] text-[var(--text-muted)]">
        How it works: each logged night adds what you were short and takes off what you slept
        over. Unlogged days are ignored, and oversleeping can clear debt but never builds a
        credit. Only the last 14 days count. This is arithmetic on your own numbers, not medical
        advice.
      </p>
    </section>
  );
}
