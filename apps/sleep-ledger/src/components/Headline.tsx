import type { Recovery } from '../lib/debt';
import { formatDay } from '../lib/dates';
import { formatDuration } from '../lib/debt';

interface Props {
  count: number;
  debt: number;
  recovery: Recovery | null;
  extraMin: number;
  average: number | null;
  needMin: number;
}

export function Headline({ count, debt, recovery, extraMin, average, needMin }: Props) {
  if (count === 0) {
    return (
      <section aria-labelledby="balance" className="py-2">
        <h2
          id="balance"
          className="font-[family-name:var(--font-display)] text-[length:var(--t-2xl)] leading-tight"
        >
          Nothing logged yet.
        </h2>
        <p className="mt-2 max-w-prose text-[var(--text-muted)]">
          Log last night below. Sleep Ledger keeps a running balance of what you owed and what
          you slept, over the last 14 days.
        </p>
      </section>
    );
  }
  const even = debt === 0;
  return (
    <section aria-labelledby="balance" aria-live="polite" className="py-2">
      <h2
        id="balance"
        className="text-[length:var(--t-sm)] font-medium tracking-wide text-[var(--text-muted)] uppercase"
      >
        {even ? 'Balance' : 'You owe yourself'}
      </h2>
      <p
        className={`tnum mt-1 font-[family-name:var(--font-display)] text-[length:var(--t-3xl)] leading-none font-semibold sm:text-[length:3.5rem] ${even ? 'text-[var(--success)]' : 'text-[var(--warn)]'}`}
        data-testid="debt"
      >
        {even ? 'Even' : formatDuration(debt)}
      </p>
      <p
        className="mt-3 max-w-prose text-[length:var(--t-lg)] text-balance"
        data-testid="recovery"
      >
        {recovery ? (
          <>
            Earliest you&rsquo;re back to even:{' '}
            <strong className="font-semibold">{formatDay(recovery.date)}</strong>
            <span className="text-[var(--text-muted)]">
              {' '}
              &mdash; {recovery.nights} {recovery.nights === 1 ? 'night' : 'nights'} of{' '}
              {formatDuration(extraMin)} extra.
            </span>
          </>
        ) : (
          <span className="text-[var(--text-muted)]">
            Over the logged nights in the last 14 days you&rsquo;ve slept what you needed.
          </span>
        )}
      </p>
      {average !== null && (
        <p className="mt-1 text-[var(--text-muted)]">
          Last 7 days you averaged{' '}
          <span className="tnum font-medium text-[var(--text)]">{formatDuration(average)}</span>{' '}
          against a need of {formatDuration(needMin)}.
        </p>
      )}
    </section>
  );
}
