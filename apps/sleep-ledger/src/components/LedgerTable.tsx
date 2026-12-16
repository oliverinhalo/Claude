import type { LedgerRow } from '../lib/debt';
import { formatDay } from '../lib/dates';
import { formatDelta, formatDuration } from '../lib/debt';

interface Props {
  rows: LedgerRow[];
  today: string;
  onEdit: (date: string, minutes?: number) => void;
  onRemove: (date: string) => void;
}

const btn =
  'inline-flex min-h-11 items-center rounded-[var(--radius)] px-2 text-sm text-[var(--text-muted)] underline decoration-[var(--border-strong)] underline-offset-2 hover:text-[var(--text)]';

export function LedgerTable({ rows, today, onEdit, onRemove }: Props) {
  const newestFirst = [...rows].reverse();
  return (
    <div
      className="relative overflow-x-auto"
      role="region"
      aria-label="Nights table"
      tabIndex={0}
    >
      <table className="w-full border-collapse text-left tnum">
        <caption className="sr-only">
          Your last 14 nights, newest first, with the running balance of sleep owed.
        </caption>
        <thead>
          <tr className="border-b border-[var(--border-strong)] text-[length:var(--t-sm)] text-[var(--text-muted)]">
            <th scope="col" className="py-2 pr-3 font-medium">
              Woke on
            </th>
            <th scope="col" className="py-2 pr-3 font-medium">
              Slept
            </th>
            <th scope="col" className="hidden py-2 pr-3 font-medium sm:table-cell">
              Vs need
            </th>
            <th scope="col" className="py-2 pr-3 text-right font-medium">
              Owed
            </th>
            <th scope="col" className="py-2 text-right font-medium">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {newestFirst.map((r) => {
            const label = formatDay(r.date) + (r.date === today ? ' (today)' : '');
            return (
              <tr key={r.date} className="border-b border-[var(--border)]">
                <th
                  scope="row"
                  className="py-1 pr-3 text-[length:var(--t-sm)] font-normal whitespace-nowrap"
                >
                  {label}
                </th>
                {r.slept === null ? (
                  <>
                    <td className="py-1 pr-3 text-[var(--text-faint)]" colSpan={3}>
                      Not logged
                    </td>
                    <td className="py-1 text-right">
                      <button type="button" className={btn} onClick={() => onEdit(r.date)}>
                        Log<span className="sr-only"> {formatDay(r.date)}</span>
                      </button>
                    </td>
                  </>
                ) : (
                  <>
                    <td className="py-1 pr-3 whitespace-nowrap">{formatDuration(r.slept)}</td>
                    <td
                      className={`hidden py-1 pr-3 whitespace-nowrap sm:table-cell ${(r.shortBy ?? 0) > 0 ? 'text-[var(--warn)]' : 'text-[var(--success)]'}`}
                    >
                      {formatDelta(-(r.shortBy ?? 0))}
                    </td>
                    <td className="py-1 pr-3 text-right font-medium whitespace-nowrap">
                      {r.balance === 0 ? '—' : formatDuration(r.balance)}
                    </td>
                    <td className="py-1 text-right">
                      <div className="flex flex-col items-end sm:flex-row sm:justify-end">
                        <button
                          type="button"
                          className={btn}
                          onClick={() => onEdit(r.date, r.slept ?? undefined)}
                        >
                          Edit<span className="sr-only"> {formatDay(r.date)}</span>
                        </button>
                        <button type="button" className={btn} onClick={() => onRemove(r.date)}>
                          Remove<span className="sr-only"> {formatDay(r.date)}</span>
                        </button>
                      </div>
                    </td>
                  </>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
