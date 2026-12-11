import { useEffect, useMemo, useState } from 'react';
import { ThemeToggle } from './components/ThemeToggle';
import { SetupForm } from './components/SetupForm';
import { Dashboard } from './components/Dashboard';
import { addWords, store, undoLast } from './lib/plan';
import { todayISO } from './lib/dates';
import type { Plan } from './lib/pace';

export function App() {
  const initial = useMemo(() => store.load(), []);
  const [plan, setPlan] = useState<Plan | null>(initial.value.plan);
  const [editing, setEditing] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const [today, setToday] = useState(todayISO());

  // Re-derive "today" when the tab regains focus, so leaving it open overnight is safe.
  useEffect(() => {
    const refresh = () => setToday(todayISO());
    window.addEventListener('focus', refresh);
    const tick = window.setInterval(refresh, 60_000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.clearInterval(tick);
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);

  // Another tab changed the plan: adopt it instead of overwriting it on the next write.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== store.key && e.key !== null) return;
      setPlan(store.load().value.plan);
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  function commit(next: Plan | null) {
    setPlan(next);
    if (next === null) {
      store.clear();
      setSaveFailed(false);
    } else setSaveFailed(!store.save({ plan: next }));
  }

  const showSetup = plan === null || editing;

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>

      <div className="mx-auto flex min-h-dvh max-w-3xl flex-col px-4 sm:px-6">
        <header className="flex items-center justify-between gap-4 py-6">
          <span className="font-[family-name:var(--font-serif)] text-lg font-semibold tracking-tight">
            Wordpace
          </span>
          <ThemeToggle />
        </header>

        <main id="main" className="flex-1 py-4">
          {initial.status === 'recovered' && plan === null && (
            <p
              role="status"
              className="mb-4 rounded-[var(--radius)] border border-[var(--border-strong)] p-3"
            >
              Your saved plan could not be read ({initial.reason}), so Wordpace started fresh.
            </p>
          )}
          {saveFailed && (
            <p
              role="alert"
              className="mb-4 rounded-[var(--radius)] border border-[var(--danger)] p-3 text-[var(--danger)]"
            >
              This browser would not save your progress. It will be lost when you close the tab.
            </p>
          )}

          <h1 className="font-[family-name:var(--font-serif)] text-[length:var(--t-3xl)] leading-tight font-semibold tracking-tight text-balance">
            {showSetup
              ? plan
                ? 'Edit your plan'
                : 'How many words, by when?'
              : 'Today’s number'}
          </h1>
          {showSetup && !plan && (
            <p className="mt-3 max-w-prose text-[length:var(--t-lg)] text-[var(--text-muted)] text-pretty">
              Set a target and a deadline. Wordpace tells you what to write today, and
              recalculates every time you log words.
            </p>
          )}

          {showSetup ? (
            <SetupForm
              {...(plan ? { initial: plan } : {})}
              {...(plan ? { onCancel: () => setEditing(false) } : {})}
              onSave={(p) => {
                commit(p);
                setEditing(false);
              }}
            />
          ) : (
            plan && (
              <Dashboard
                plan={plan}
                today={today}
                onAdd={(w) => commit(addWords(plan, today, w))}
                onUndo={() => commit(undoLast(plan))}
                onEdit={() => setEditing(true)}
                onReset={() => commit(null)}
              />
            )
          )}
        </main>

        <footer className="border-t border-[var(--border)] py-6 text-sm text-[var(--text-faint)]">
          <p>
            Runs entirely in your browser. Your plan never leaves this device.{' '}
            <a
              className="underline decoration-[var(--border-strong)] underline-offset-2 hover:text-[var(--text)]"
              href="https://github.com/oliverinhalo/wordpace"
            >
              Source
            </a>
          </p>
        </footer>
      </div>
    </>
  );
}
