import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { formatDay } from '../lib/dates';
import { formatDuration, parseDuration } from '../lib/debt';

export interface LogFormHandle {
  /** Load a date (and optionally its minutes) into the form and focus the duration field. */
  prefill: (date: string, minutes?: number) => void;
  /** A night was removed: if the form is still showing its loaded value, clear it. */
  forget: (date: string) => void;
}

interface Props {
  today: string;
  existing: Record<string, number>;
  onLog: (date: string, minutes: number) => string | null;
}

const CHIPS = ['5h', '6h', '7h', '8h'] as const;
const inputClass =
  'min-h-11 w-full rounded-[var(--radius)] border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-[var(--text)] placeholder:text-[var(--text-faint)]';

export const LogForm = forwardRef<LogFormHandle, Props>(function LogForm(
  { today, existing, onLog },
  ref,
) {
  const [date, setDate] = useState(today);
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState('');
  const durationRef = useRef<HTMLInputElement>(null);
  const lastToday = useRef(today);

  // When midnight passes, a form still parked on the old "today" follows the new one.
  useEffect(() => {
    if (date === lastToday.current) setDate(today);
    lastToday.current = today;
  }, [today, date]);

  useImperativeHandle(ref, () => ({
    prefill: (d, minutes) => {
      setDate(d);
      setText(minutes === undefined ? '' : formatDuration(minutes).replace(/ /g, ''));
      setError(null);
      durationRef.current?.focus();
    },
    forget: (d) => {
      if (d === date) {
        setText('');
        setError(null);
      }
    },
  }));

  const replacing = existing[date];

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const minutes = parseDuration(text);
    if (minutes === null) {
      setError(
        text.trim() === ''
          ? 'Enter how long you slept, like 6h30.'
          : `“${text.trim().slice(0, 24)}” isn't a duration I can read. Try 6h30, 6:30 or 6.5 (up to 16 hours).`,
      );
      durationRef.current?.focus();
      return;
    }
    const problem = onLog(date, minutes);
    if (problem) {
      setError(problem);
      return;
    }
    setError(null);
    setText('');
    setStatus(`Logged ${formatDuration(minutes)} for ${formatDay(date)}.`);
    durationRef.current?.focus();
  }

  return (
    <form
      onSubmit={submit}
      noValidate
      aria-labelledby="log-heading"
      className="rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface-raised)] p-4 shadow-[var(--shadow-sm)] sm:p-6"
    >
      <h2 id="log-heading" className="text-[length:var(--t-lg)] font-semibold">
        Log a night
      </h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-[minmax(0,12rem)_minmax(0,1fr)]">
        <div>
          <label htmlFor="night-date" className="block text-sm font-medium">
            Woke up on
          </label>
          <input
            id="night-date"
            type="date"
            value={date}
            max={today}
            required
            onChange={(e) => setDate(e.target.value || today)}
            className={`${inputClass} mt-1`}
          />
        </div>
        <div>
          <label htmlFor="night-duration" className="block text-sm font-medium">
            Slept for{' '}
            <span className="font-normal text-[var(--text-muted)]">(include naps)</span>
          </label>
          <input
            id="night-duration"
            ref={durationRef}
            type="text"
            inputMode="text"
            autoComplete="off"
            maxLength={12}
            placeholder="6h30"
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              if (error) setError(null);
            }}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? 'night-error night-hint' : 'night-hint'}
            className={`${inputClass} tnum mt-1`}
          />
        </div>
      </div>
      <p id="night-hint" className="mt-2 text-[length:var(--t-sm)] text-[var(--text-muted)]">
        {replacing !== undefined
          ? `Replaces the ${formatDuration(replacing)} logged for ${formatDay(date)}.`
          : 'Type 6h30, 6:30, 6.5 or 390 (minutes).'}
      </p>
      {error && (
        <p
          id="night-error"
          role="alert"
          className="mt-2 text-sm font-medium text-[var(--danger)]"
        >
          {error}
        </p>
      )}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button
          type="submit"
          className="min-h-11 rounded-[var(--radius)] bg-[var(--accent)] px-5 font-semibold text-[var(--accent-text)] transition-opacity duration-[var(--dur-state)] hover:opacity-90"
        >
          {replacing !== undefined ? 'Replace night' : 'Log it'}
        </button>
        <span className="mx-1 text-sm text-[var(--text-muted)]" aria-hidden="true">
          or
        </span>
        {CHIPS.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => {
              setText(c);
              setError(null);
              durationRef.current?.focus();
            }}
            className="min-h-11 min-w-11 rounded-[var(--radius)] border border-[var(--border-strong)] px-3 text-sm tnum text-[var(--text-muted)] hover:text-[var(--text)]"
            aria-label={`Fill in ${c}`}
          >
            {c}
          </button>
        ))}
      </div>
      <p role="status" className="sr-only">
        {status}
      </p>
    </form>
  );
});
