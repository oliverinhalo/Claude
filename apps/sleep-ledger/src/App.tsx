import { useRef } from 'react';
import { ThemeToggle } from './components/ThemeToggle';
import { Headline } from './components/Headline';
import { Strip } from './components/Strip';
import { LogForm, type LogFormHandle } from './components/LogForm';
import { LedgerTable } from './components/LedgerTable';
import { Assumptions } from './components/Assumptions';
import { useLedger } from './lib/useLedger';
import { formatDay } from './lib/dates';
import { formatDuration } from './lib/debt';

const card =
  'rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface-raised)] p-4 shadow-[var(--shadow-sm)] sm:p-6';
const linkBtn =
  'inline-flex min-h-11 items-center rounded-[var(--radius)] px-2 text-sm underline decoration-[var(--border-strong)] underline-offset-2 hover:text-[var(--text)]';

function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

export function App() {
  const ledger = useLedger();
  const form = useRef<LogFormHandle>(null);
  const empty = ledger.count === 0;

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>

      <div className="mx-auto flex min-h-dvh max-w-3xl flex-col px-4 sm:px-6">
        <header className="flex items-center justify-between gap-4 py-6">
          <span className="font-[family-name:var(--font-display)] text-[length:var(--t-lg)] font-semibold tracking-tight">
            <span aria-hidden="true">☾ </span>Sleep Ledger
          </span>
          <ThemeToggle />
        </header>

        <main id="main" className="flex-1 space-y-8 pb-8">
          <h1 className="sr-only">
            Sleep Ledger: your sleep debt and the date you&rsquo;re back to even
          </h1>

          {ledger.notice && (
            <div
              role="status"
              className="flex items-start justify-between gap-3 rounded-[var(--radius)] border border-[var(--border-strong)] bg-[var(--surface-sunken)] p-3 text-sm"
            >
              <p>{ledger.notice}</p>
              <button type="button" className={linkBtn} onClick={ledger.dismissNotice}>
                Dismiss
              </button>
            </div>
          )}
          {ledger.saveFailed && (
            <p role="alert" className="text-sm font-medium text-[var(--danger)]">
              This browser won&rsquo;t let Sleep Ledger save, so your nights will be gone when
              you close the tab. Export a CSV to keep them.
            </p>
          )}

          <Headline
            count={ledger.count}
            debt={ledger.debt}
            recovery={ledger.recovery}
            extraMin={ledger.state.extraMin}
            average={ledger.average}
            needMin={ledger.state.needMin}
          />

          {ledger.state.example && (
            <p className="rounded-[var(--radius)] border border-[var(--border-strong)] bg-[var(--surface-sunken)] p-3 text-sm">
              This is an example week, not your sleep. Log a real night and it&rsquo;s replaced.
            </p>
          )}

          {empty && (
            <div className={card}>
              <p className="max-w-prose">
                Not sure what this does? See it with a made-up week of broken sleep first.
              </p>
              <button
                type="button"
                onClick={ledger.loadExample}
                className="mt-3 min-h-11 rounded-[var(--radius)] border border-[var(--border-strong)] px-5 font-semibold hover:border-[var(--accent)]"
              >
                Try an example week
              </button>
            </div>
          )}

          <LogForm
            ref={form}
            today={ledger.today}
            existing={ledger.state.nights}
            onLog={ledger.logNight}
          />

          <section aria-labelledby="ledger-heading" className={card}>
            <h2 id="ledger-heading" className="text-[length:var(--t-lg)] font-semibold">
              The ledger
            </h2>
            <div className="mt-3">
              <Strip rows={ledger.rows} needMin={ledger.state.needMin} />
            </div>
            <div className="mt-4">
              <LedgerTable
                rows={ledger.rows}
                today={ledger.today}
                onEdit={(d, m) => form.current?.prefill(d, m)}
                onRemove={(d) => {
                  ledger.removeNight(d);
                  form.current?.forget(d);
                }}
              />
            </div>
            <div aria-live="polite" className="min-h-0">
              {ledger.removed && (
                <p className="mt-3 flex flex-wrap items-center gap-2 text-sm">
                  Removed {formatDuration(ledger.removed.minutes)} for{' '}
                  {formatDay(ledger.removed.date)}.
                  <button
                    type="button"
                    onClick={ledger.undoRemove}
                    className={`${linkBtn} font-semibold text-[var(--accent)]`}
                  >
                    Undo
                  </button>
                </p>
              )}
            </div>
            {!empty && (
              <div className="mt-2 flex flex-wrap gap-2 border-t border-[var(--border)] pt-3">
                <button
                  type="button"
                  className={`${linkBtn} text-[var(--text-muted)]`}
                  onClick={() => download('sleep-ledger.csv', ledger.csv())}
                >
                  Export CSV
                </button>
                <button
                  type="button"
                  className={`${linkBtn} text-[var(--text-muted)]`}
                  onClick={() => {
                    if (
                      window.confirm(
                        'Delete every logged night? Export a CSV first if you want a copy.',
                      )
                    )
                      ledger.clearAll();
                  }}
                >
                  {ledger.state.example ? 'Clear example' : 'Delete all nights'}
                </button>
              </div>
            )}
          </section>

          <div className={card}>
            <Assumptions
              needMin={ledger.state.needMin}
              extraMin={ledger.state.extraMin}
              onNeed={ledger.setNeed}
              onExtra={ledger.setExtra}
            />
          </div>
        </main>

        <footer className="border-t border-[var(--border)] py-6 text-sm text-[var(--text-muted)]">
          <p>
            Runs entirely in your browser, works offline, and your nights never leave this
            device.{' '}
            <a
              className="underline decoration-[var(--border-strong)] underline-offset-2 hover:text-[var(--text)]"
              href="https://github.com/oliverinhalo/sleep-ledger"
            >
              Source
            </a>
          </p>
        </footer>
      </div>
    </>
  );
}
