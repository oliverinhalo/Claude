import { useState, type FormEvent } from 'react';
import { addDays, parseWords, todayISO } from '../lib/dates';
import { validateSetup, type Plan } from '../lib/pace';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const field =
  'mt-1 block min-h-11 w-full rounded-[var(--radius)] border border-[var(--border-strong)] bg-[var(--surface-raised)] px-3 text-[var(--text)]';

export function SetupForm({
  initial,
  onSave,
  onCancel,
}: {
  initial?: Plan;
  onSave: (plan: Plan) => void;
  onCancel?: () => void;
}) {
  const today = todayISO();
  const [title, setTitle] = useState(initial?.title ?? '');
  const [target, setTarget] = useState(String(initial?.target ?? 50000));
  const [baseline, setBaseline] = useState(String(initial?.baseline ?? 0));
  const [start, setStart] = useState(initial?.start ?? today);
  const [deadline, setDeadline] = useState(initial?.deadline ?? addDays(today, 29));
  const [rest, setRest] = useState<number[]>(initial?.rest ?? []);
  const [errors, setErrors] = useState<ReturnType<typeof validateSetup>['errors']>({});

  function submit(e: FormEvent) {
    e.preventDefault();
    const input = {
      title: title.trim(),
      target: parseWords(target) ?? Number.NaN,
      baseline: baseline.trim() === '' ? 0 : (parseWords(baseline) ?? Number.NaN),
      start,
      deadline,
      rest,
    };
    const result = validateSetup(input);
    setErrors(result.errors);
    if (!result.ok) return;
    onSave({ ...input, log: initial?.log ?? [] });
  }

  const err = (id: string, msg?: string) =>
    msg ? (
      <p id={id} role="alert" className="mt-1 text-sm text-[var(--danger)]">
        {msg}
      </p>
    ) : null;

  return (
    <form onSubmit={submit} noValidate className="mt-8 grid gap-5" aria-label="Plan setup">
      <div>
        <label htmlFor="title">What are you writing? (optional)</label>
        <input
          id="title"
          className={field}
          value={title}
          maxLength={120}
          onChange={(e) => setTitle(e.target.value)}
          aria-describedby={errors.title ? 'title-err' : undefined}
          placeholder="The novel, the thesis, the grant"
        />
        {err('title-err', errors.title)}
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="target">Target, in words</label>
          <input
            id="target"
            className={`${field} tnum`}
            inputMode="numeric"
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            aria-invalid={!!errors.target}
            aria-describedby={errors.target ? 'target-err' : undefined}
          />
          {err('target-err', errors.target)}
        </div>
        <div>
          <label htmlFor="baseline">Already written</label>
          <input
            id="baseline"
            className={`${field} tnum`}
            inputMode="numeric"
            value={baseline}
            onChange={(e) => setBaseline(e.target.value)}
            aria-invalid={!!errors.baseline}
            aria-describedby={errors.baseline ? 'baseline-err' : undefined}
          />
          {err('baseline-err', errors.baseline)}
        </div>
        <div>
          <label htmlFor="start">Start date</label>
          <input
            id="start"
            type="date"
            className={field}
            value={start}
            onChange={(e) => setStart(e.target.value)}
          />
        </div>
        <div>
          <label htmlFor="deadline">Deadline (last day to write)</label>
          <input
            id="deadline"
            type="date"
            className={field}
            value={deadline}
            onChange={(e) => setDeadline(e.target.value)}
            aria-invalid={!!errors.deadline}
            aria-describedby={errors.deadline ? 'deadline-err' : undefined}
          />
          {err('deadline-err', errors.deadline)}
        </div>
      </div>
      <fieldset>
        <legend>Rest days (no writing planned)</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {DAYS.map((d, i) => (
            <label
              key={d}
              className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-[var(--radius)] border border-[var(--border-strong)] bg-[var(--surface-raised)] px-3 has-[:checked]:border-[var(--accent)] has-[:checked]:bg-[var(--accent)] has-[:checked]:text-[var(--accent-text)] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[var(--focus)]"
            >
              <input
                type="checkbox"
                className="sr-only"
                checked={rest.includes(i)}
                onChange={(e) =>
                  setRest(e.target.checked ? [...rest, i].sort() : rest.filter((x) => x !== i))
                }
              />
              {d}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="flex flex-wrap gap-3">
        <button type="submit" className="btn btn-primary">
          {initial ? 'Save plan' : 'Show me today’s number'}
        </button>
        {onCancel && (
          <button type="button" className="btn" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
