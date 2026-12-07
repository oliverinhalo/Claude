import { useRef, useState, type FormEvent } from 'react';
import { addDays, formatDate, parseWords } from '../lib/dates';
import { computePace, dayTotal, type Plan } from '../lib/pace';

const fmt = (n: number) => Math.round(n).toLocaleString();

export function Dashboard({
  plan,
  today,
  onAdd,
  onUndo,
  onEdit,
  onReset,
}: {
  plan: Plan;
  today: string;
  onAdd: (words: number) => void;
  onUndo: () => void;
  onEdit: () => void;
  onReset: () => void;
}) {
  const pace = computePace(plan, today);
  const [value, setValue] = useState('');
  const [msg, setMsg] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const progress =
    pace.phase === 'finished'
      ? 1
      : pace.phase === 'active' && pace.quota > 0
        ? Math.min(1, pace.todayWritten / pace.quota)
        : 0;
  const R = 54;
  const C = 2 * Math.PI * R;

  function submit(e: FormEvent) {
    e.preventDefault();
    const n = parseWords(value);
    if (n === null || n === 0 || Math.abs(n) > 1_000_000) {
      setMsg('Enter a whole number of words, like 450 (or -50 to correct).');
      return;
    }
    setMsg('');
    onAdd(n);
    setValue('');
    input.current?.focus();
  }

  const days = Array.from({ length: 14 }, (_, i) => addDays(today, i - 13));
  const bars = days.map((date) => ({ date, total: dayTotal(plan, date) }));
  const max = Math.max(1, pace.quota, ...bars.map((b) => b.total));

  let headline: string;
  let sub: string;
  switch (pace.phase) {
    case 'finished':
      headline = '✓';
      sub = `Target reached: ${fmt(pace.written)} words. Take the rest of the day.`;
      break;
    case 'overdue':
      headline = fmt(pace.remaining);
      sub = `words still to go. The deadline was ${formatDate(plan.deadline)}.`;
      break;
    case 'upcoming':
      headline = fmt(pace.quota);
      sub = `words a day once you start on ${formatDate(plan.start)}.`;
      break;
    case 'rest':
      headline = 'Rest';
      sub = pace.nextWritingDay
        ? `Today is a rest day. ${formatDate(pace.nextWritingDay)}: ${fmt(pace.quota)} words.`
        : 'Today is a rest day.';
      break;
    default:
      headline = pace.leftToday > 0 ? fmt(pace.leftToday) : '0';
      sub =
        pace.leftToday > 0
          ? `words to go today, of ${fmt(pace.quota)}.`
          : `Done for today. ${fmt(pace.todayWritten)} written, ${fmt(pace.quota)} asked.`;
  }

  const total = plan.target;
  const overall = Math.min(1, pace.written / total);

  return (
    <div className="mt-8">
      {plan.title && (
        <p className="text-[var(--text-muted)] [overflow-wrap:anywhere]">{plan.title}</p>
      )}

      <section
        aria-label="Today"
        className="mt-2 flex flex-col items-center gap-6 rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface-raised)] p-6 text-center shadow-[var(--shadow-sm)] sm:flex-row sm:text-left"
      >
        <div className="relative size-40 shrink-0" aria-hidden="true">
          <svg viewBox="0 0 120 120" className="size-full -rotate-90">
            <circle cx="60" cy="60" r={R} fill="none" stroke="var(--border)" strokeWidth="8" />
            <circle
              cx="60"
              cy="60"
              r={R}
              fill="none"
              stroke="var(--accent)"
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={C}
              strokeDashoffset={C * (1 - progress)}
              style={{ transition: 'stroke-dashoffset var(--dur-enter) var(--ease-enter)' }}
            />
          </svg>
          <span className="absolute inset-0 grid place-items-center font-[family-name:var(--font-serif)] text-[length:var(--t-sm)] text-[var(--text-muted)]">
            {Math.round(progress * 100)}%
          </span>
        </div>
        <div>
          <p
            className="tnum font-[family-name:var(--font-serif)] leading-none font-semibold tracking-tight"
            style={{ fontSize: 'clamp(3.5rem, 14vw, 6rem)' }}
            data-testid="headline"
          >
            {headline}
          </p>
          <p
            className="mt-2 text-[length:var(--t-lg)] text-[var(--text-muted)]"
            aria-live="polite"
          >
            {sub}
          </p>
        </div>
      </section>

      {pace.phase !== 'finished' && pace.phase !== 'upcoming' && (
        <form onSubmit={submit} className="mt-6" aria-label="Log words">
          <label htmlFor="words" className="font-medium">
            Words you just wrote
          </label>
          <div className="mt-1 flex gap-2">
            <input
              id="words"
              ref={input}
              className="tnum min-h-11 w-full min-w-0 rounded-[var(--radius)] border border-[var(--border-strong)] bg-[var(--surface-raised)] px-3 text-[var(--text)]"
              inputMode="numeric"
              autoComplete="off"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              aria-describedby={msg ? 'words-err' : undefined}
              aria-invalid={!!msg}
              placeholder="450"
            />
            <button type="submit" className="btn btn-primary">
              Add
            </button>
            <button
              type="button"
              className="btn"
              onClick={onUndo}
              disabled={plan.log.length === 0}
            >
              Undo
            </button>
          </div>
          {msg && (
            <p id="words-err" role="alert" className="mt-1 text-sm text-[var(--danger)]">
              {msg}
            </p>
          )}
        </form>
      )}

      <dl className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Stat label="Written" value={`${fmt(pace.written)} / ${fmt(total)}`} />
        <Stat label="Remaining" value={fmt(pace.remaining)} />
        <Stat
          label="Writing days left"
          value={String(
            pace.phase === 'overdue' || pace.phase === 'finished' ? 0 : pace.daysLeft,
          )}
        />
        <Stat
          label={pace.aheadBy >= 0 ? 'Ahead of plan' : 'Behind plan'}
          value={`${fmt(Math.abs(pace.aheadBy))} words`}
        />
      </dl>

      <div
        className="mt-4 h-2 overflow-hidden rounded-full bg-[var(--border)]"
        role="progressbar"
        aria-label="Overall progress"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(overall * 100)}
      >
        <div className="h-full bg-[var(--accent)]" style={{ width: `${overall * 100}%` }} />
      </div>

      {pace.projectedFinish && pace.phase !== 'finished' && (
        <p className="mt-4 text-[var(--text-muted)]">
          At your pace of the last two weeks you finish on{' '}
          <strong className="text-[var(--text)]">{formatDate(pace.projectedFinish)}</strong>
          {pace.projectedFinish > plan.deadline
            ? ', after your deadline.'
            : ', before your deadline.'}
        </p>
      )}

      <section aria-labelledby="hist" className="mt-8">
        <h2 id="hist" className="text-[length:var(--t-lg)] font-semibold">
          Last 14 days
        </h2>
        <ul className="mt-3 flex h-24 items-end gap-1" aria-label="Words per day, oldest first">
          {bars.map(({ date: d, total }) => (
            <li
              key={d}
              className="flex h-full flex-1 items-end"
              title={`${formatDate(d)}: ${fmt(total)}`}
            >
              <span className="sr-only">{`${formatDate(d)}: ${fmt(total)} words`}</span>
              <span
                aria-hidden="true"
                className={`block w-full rounded-t-sm ${d === today ? 'bg-[var(--accent)]' : 'bg-[var(--border-strong)]'}`}
                style={{
                  height: `${Math.max(total > 0 ? 4 : 1, (total / max) * 100)}%`,
                }}
              />
            </li>
          ))}
        </ul>
      </section>

      <div className="mt-8 flex flex-wrap gap-3">
        <button type="button" className="btn" onClick={onEdit}>
          Edit plan
        </button>
        {confirmReset ? (
          <>
            <button type="button" className="btn btn-danger" onClick={onReset}>
              Yes, delete this plan and its log
            </button>
            <button type="button" className="btn" onClick={() => setConfirmReset(false)}>
              Keep it
            </button>
          </>
        ) : (
          <button type="button" className="btn" onClick={() => setConfirmReset(true)}>
            Start over
          </button>
        )}
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[var(--radius)] border border-[var(--border)] p-3">
      <dt className="text-sm text-[var(--text-muted)]">{label}</dt>
      <dd className="tnum mt-1 text-[length:var(--t-lg)] font-semibold">{value}</dd>
    </div>
  );
}
