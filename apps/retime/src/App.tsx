import { useMemo, useRef, useState } from 'react';
import { ThemeToggle } from './components/ThemeToggle';
import { Timeline } from './components/Timeline';
import {
  ParseError,
  parseSubtitles,
  serializeSubtitles,
  type ParsedFile,
  type SubFormat,
} from './lib/subtitles';
import { formatOffset, formatTimecode, parseHuman } from './lib/time';
import {
  applyMap,
  COMMON_FPS,
  fpsMap,
  IDENTITY,
  shiftMap,
  twoPointMap,
  type LinearMap,
} from './lib/transform';
import { prefsStore, type Mode, type Prefs } from './lib/prefs';
import { SAMPLE, SAMPLE_NAME } from './lib/sample';

const MAX_BYTES = 5_000_000;
const field =
  'min-h-11 w-full rounded-[var(--radius)] border border-[var(--border-strong)] bg-[var(--surface-raised)] px-3 font-mono tnum text-[var(--text)]';
const btn =
  'inline-flex min-h-11 items-center justify-center rounded-[var(--radius)] border border-[var(--border-strong)] bg-[var(--surface-raised)] px-4 text-sm font-medium text-[var(--text)] transition-colors duration-[var(--dur-state)] hover:border-[var(--accent)]';
const btnPrimary =
  'inline-flex min-h-11 items-center justify-center rounded-[var(--radius)] bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--accent-text)] transition-opacity duration-[var(--dur-state)] hover:opacity-90 disabled:opacity-40';

interface Loaded {
  name: string;
  file: ParsedFile;
}

const MODES: { id: Mode; label: string; hint: string }[] = [
  { id: 'shift', label: 'Shift', hint: 'Everything is early or late by the same amount.' },
  {
    id: 'sync',
    label: 'Sync two points',
    hint: 'Starts fine, then drifts. Say when two lines really appear.',
  },
  { id: 'fps', label: 'Frame rate', hint: 'Made for a different frame rate than your video.' },
];

/** Indexes offered in a line picker: the first 2000, plus the current choice so it is never hidden. */
function selectable(count: number, selected: number): number[] {
  const n = Math.min(count, 2000);
  const out = Array.from({ length: n }, (_, i) => i);
  if (selected >= n && selected < count) out.push(selected);
  return out;
}

function load(name: string, text: string): Loaded {
  return { name, file: parseSubtitles(text) };
}

export function App() {
  const [loaded, setLoaded] = useState<Loaded | null>(() => load(SAMPLE_NAME, SAMPLE));
  const [error, setError] = useState<string | null>(null);
  const [prefs, setPrefs] = useState<Prefs>(() => prefsStore.load().value);
  const [format, setFormat] = useState<SubFormat | null>(null);
  const [aIdx, setAIdx] = useState(0);
  const [bIdx, setBIdx] = useState(-1);
  const [aTime, setATime] = useState('');
  const [bTime, setBTime] = useState('');
  const [pasteText, setPasteText] = useState('');
  const [copied, setCopied] = useState(false);
  const [dragging, setDragging] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const update = (patch: Partial<Prefs>) => {
    const next = { ...prefs, ...patch };
    setPrefs(next);
    prefsStore.save(next);
  };

  const cues = useMemo(() => loaded?.file.cues ?? [], [loaded]);
  const outFormat: SubFormat = format ?? loaded?.file.format ?? 'srt';
  const bi = bIdx < 0 ? Math.max(0, cues.length - 1) : Math.min(bIdx, cues.length - 1);
  const ai = Math.min(aIdx, Math.max(0, cues.length - 1));

  const plan = useMemo((): { map: LinearMap; error: string | null; summary: string } => {
    if (prefs.mode === 'shift') {
      const ms = parseHuman(prefs.shift);
      if (ms === null)
        return {
          map: IDENTITY,
          error: 'Enter a shift like -3, +1.5, 2500ms or 0:00:02,500.',
          summary: '',
        };
      return {
        map: shiftMap(ms),
        error: null,
        summary: `Every line moves ${formatOffset(ms)}.`,
      };
    }
    if (prefs.mode === 'fps') {
      const r = fpsMap(prefs.fpsFrom, prefs.fpsTo);
      if (!r.ok) return { map: IDENTITY, error: r.error, summary: '' };
      return {
        map: r.map,
        error: null,
        summary: `Timing scaled by ${r.map.factor.toFixed(5)}.`,
      };
    }
    const ta = parseHuman(aTime);
    const tb = parseHuman(bTime);
    if (ta === null || tb === null) {
      return {
        map: IDENTITY,
        error: 'Enter when both lines really appear, e.g. 0:01:12.4.',
        summary: '',
      };
    }
    const ca = cues[ai];
    const cb = cues[bi];
    if (!ca || !cb) return { map: IDENTITY, error: 'Pick two lines.', summary: '' };
    const r = twoPointMap([ca.start, ta], [cb.start, tb]);
    if (!r.ok) return { map: IDENTITY, error: r.error, summary: '' };
    const drift = (r.map.factor - 1) * 100;
    return {
      map: r.map,
      error: null,
      summary: `Offset ${formatOffset(r.map.offset)}, stretched ${drift >= 0 ? '+' : '−'}${Math.abs(drift).toFixed(3)}%.`,
    };
  }, [prefs, aTime, bTime, cues, ai, bi]);

  const result = useMemo(() => applyMap(cues, plan.error ? IDENTITY : plan.map), [cues, plan]);

  const accept = (name: string, text: string) => {
    try {
      const next = load(name, text);
      setLoaded(next);
      setError(null);
      setFormat(null);
      setAIdx(0);
      setBIdx(-1);
      setATime('');
      setBTime('');
    } catch (e) {
      setError(e instanceof ParseError ? e.message : 'That file could not be read.');
    }
  };

  const readFile = async (f: File | undefined) => {
    if (!f) return;
    if (f.size > MAX_BYTES) {
      setError(
        'That file is over 5 MB — subtitle files are usually under 200 KB. Is it the right one?',
      );
      return;
    }
    accept(f.name, await f.text());
  };

  const output = () => serializeSubtitles(result.cues, outFormat);
  const baseName = (loaded?.name ?? 'subtitles').replace(/\.(srt|vtt|txt)$/i, '');
  const outName = `${baseName}.retimed.${outFormat}`;

  const download = () => {
    const url = URL.createObjectURL(new Blob([output()], { type: 'text/plain;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = outName;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(output());
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setError('Copy was blocked by the browser — use Download instead.');
    }
  };

  const lineLabel = (i: number) => {
    const c = cues[i];
    if (!c) return '';
    return `${i + 1}. ${formatTimecode(c.start)}  ${c.text.replace(/\s+/g, ' ').slice(0, 40)}`;
  };

  const preview = cues.length
    ? [...new Set([0, 1, Math.floor(cues.length / 2), cues.length - 1])].filter(
        (i) => i < cues.length,
      )
    : [];

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>

      <div className="mx-auto flex min-h-dvh max-w-3xl flex-col px-4 sm:px-6">
        <header className="flex items-center justify-between gap-4 py-6">
          <span className="font-mono text-sm tracking-tight text-[var(--text-faint)]">
            retime · 00:00:00,000
          </span>
          <ThemeToggle />
        </header>

        <main id="main" className="flex-1 py-4">
          <h1 className="font-[family-name:var(--font-serif)] text-[length:var(--t-3xl)] leading-tight font-semibold tracking-tight text-balance">
            Retime
          </h1>
          <p className="mt-3 max-w-prose text-[length:var(--t-lg)] text-[var(--text-muted)] text-pretty">
            Fix subtitles that are out of sync with your video. Shift them, stretch them, or
            change the frame rate — right here, nothing uploaded.
          </p>

          <section aria-labelledby="s-file" className="mt-8">
            <h2
              id="s-file"
              className="font-[family-name:var(--font-serif)] text-[length:var(--t-xl)] font-semibold"
            >
              1. Your file
            </h2>
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                void readFile(e.dataTransfer.files[0]);
              }}
              className={`mt-3 flex flex-wrap items-center gap-3 rounded-[var(--radius-lg)] border border-dashed p-4 ${dragging ? 'border-[var(--accent)] bg-[var(--surface-sunken)]' : 'border-[var(--border-strong)] bg-[var(--surface-raised)]'}`}
            >
              <input
                ref={fileRef}
                id="file"
                aria-label="Subtitle file"
                tabIndex={-1}
                type="file"
                accept=".srt,.vtt,.txt,text/*"
                className="sr-only"
                onChange={(e) => {
                  void readFile(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                className={btnPrimary}
                onClick={() => fileRef.current?.click()}
              >
                Choose a .srt or .vtt file
              </button>
              <span className="text-sm text-[var(--text-muted)]">or drop it here.</span>
              {loaded ? (
                <button type="button" className={btn} onClick={() => setLoaded(null)}>
                  Clear
                </button>
              ) : (
                <button
                  type="button"
                  className={btn}
                  onClick={() => accept(SAMPLE_NAME, SAMPLE)}
                >
                  Use the sample
                </button>
              )}
              {loaded && (
                <p className="basis-full text-sm text-[var(--text-muted)]" aria-live="polite">
                  <strong className="font-mono font-medium text-[var(--text)]">
                    {loaded.name}
                  </strong>{' '}
                  · {loaded.file.format.toUpperCase()} · {cues.length} lines
                  {loaded.file.skipped > 0 &&
                    ` · ${loaded.file.skipped} unreadable blocks skipped`}
                  {loaded.name === SAMPLE_NAME && ' · a sample, so you can see how it works'}
                </p>
              )}
            </div>
            {error && (
              <p role="alert" className="mt-3 text-sm font-medium text-[var(--danger)]">
                {error}
              </p>
            )}
            <details className="mt-3 text-sm">
              <summary className="min-h-6 cursor-pointer text-[var(--text-muted)]">
                Paste subtitle text instead
              </summary>
              <label htmlFor="paste" className="sr-only">
                Subtitle text
              </label>
              <textarea
                id="paste"
                rows={5}
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
                className={`${field} mt-2 py-2 text-sm`}
                placeholder={'1\n00:00:01,000 --> 00:00:03,000\nHello'}
              />
              <button
                type="button"
                className={`${btn} mt-2`}
                onClick={() => accept('pasted.srt', pasteText)}
              >
                Use this text
              </button>
            </details>
          </section>

          {loaded && (
            <>
              <section aria-labelledby="s-fix" className="mt-10">
                <h2
                  id="s-fix"
                  className="font-[family-name:var(--font-serif)] text-[length:var(--t-xl)] font-semibold"
                >
                  2. What is wrong?
                </h2>
                <div
                  role="radiogroup"
                  aria-label="Kind of fix"
                  className="mt-3 grid gap-2 sm:grid-cols-3"
                >
                  {MODES.map((m) => (
                    <label
                      key={m.id}
                      className={`cursor-pointer rounded-[var(--radius)] border p-3 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-[var(--focus)] ${prefs.mode === m.id ? 'border-[var(--accent)] bg-[var(--surface-raised)]' : 'border-[var(--border)]'}`}
                    >
                      <input
                        type="radio"
                        name="mode"
                        className="sr-only"
                        checked={prefs.mode === m.id}
                        onChange={() => update({ mode: m.id })}
                      />
                      <span className="block font-semibold">{m.label}</span>
                      <span className="block text-sm text-[var(--text-muted)]">{m.hint}</span>
                    </label>
                  ))}
                </div>

                <div className="mt-4">
                  {prefs.mode === 'shift' && (
                    <div className="max-w-xs">
                      <label htmlFor="shift" className="text-sm font-medium">
                        Move every line by
                      </label>
                      <input
                        id="shift"
                        className={`${field} mt-1`}
                        value={prefs.shift}
                        onChange={(e) => update({ shift: e.target.value })}
                        inputMode="text"
                        autoComplete="off"
                        aria-describedby="shift-help"
                      />
                      <p id="shift-help" className="mt-1 text-sm text-[var(--text-muted)]">
                        Seconds. Negative = earlier, positive = later. <code>-3</code>,{' '}
                        <code>+1.5</code>, <code>2500ms</code> all work.
                      </p>
                    </div>
                  )}

                  {prefs.mode === 'fps' && (
                    <div className="grid max-w-md grid-cols-2 gap-3">
                      {(['fpsFrom', 'fpsTo'] as const).map((k) => (
                        <div key={k}>
                          <label htmlFor={k} className="text-sm font-medium">
                            {k === 'fpsFrom' ? 'File was made for (fps)' : 'My video is (fps)'}
                          </label>
                          <input
                            id={k}
                            list="fps-list"
                            type="number"
                            step="any"
                            min="1"
                            className={`${field} mt-1`}
                            value={Number.isFinite(prefs[k]) ? prefs[k] : ''}
                            onChange={(e) => update({ [k]: e.target.valueAsNumber })}
                          />
                        </div>
                      ))}
                      <datalist id="fps-list">
                        {COMMON_FPS.map((f) => (
                          <option key={f} value={f} />
                        ))}
                      </datalist>
                    </div>
                  )}

                  {prefs.mode === 'sync' && (
                    <div className="grid gap-4 sm:grid-cols-2">
                      {(
                        [
                          ['First line', ai, setAIdx, aTime, setATime, 'a'],
                          ['Last line', bi, setBIdx, bTime, setBTime, 'b'],
                        ] as const
                      ).map(([title, idx, setIdx, time, setTime, k]) => (
                        <fieldset
                          key={k}
                          className="min-w-0 rounded-[var(--radius)] border border-[var(--border)] p-3"
                        >
                          <legend className="px-1 text-sm font-semibold">{title}</legend>
                          <label htmlFor={`${k}-line`} className="text-sm">
                            Pick a line
                          </label>
                          <select
                            id={`${k}-line`}
                            className={`${field} mt-1 text-sm`}
                            value={idx}
                            onChange={(e) => setIdx(Number(e.target.value))}
                          >
                            {selectable(cues.length, idx).map((i) => (
                              <option key={i} value={i}>
                                {lineLabel(i)}
                              </option>
                            ))}
                          </select>
                          <label htmlFor={`${k}-time`} className="mt-3 block text-sm">
                            It really appears at
                          </label>
                          <input
                            id={`${k}-time`}
                            className={`${field} mt-1`}
                            value={time}
                            onChange={(e) => setTime(e.target.value)}
                            placeholder="0:01:12.4"
                            autoComplete="off"
                          />
                        </fieldset>
                      ))}
                    </div>
                  )}
                </div>
              </section>

              <section aria-labelledby="s-out" className="mt-10">
                <h2
                  id="s-out"
                  className="font-[family-name:var(--font-serif)] text-[length:var(--t-xl)] font-semibold"
                >
                  3. Check and download
                </h2>
                {plan.error ? (
                  <p role="status" className="mt-3 text-sm text-[var(--text-muted)]">
                    {plan.error}
                  </p>
                ) : (
                  <p role="status" className="mt-3 text-sm text-[var(--text-muted)]">
                    {plan.summary}
                    {result.clamped > 0 &&
                      ` ${result.clamped} line(s) started before zero and were set to 0.`}
                    {result.dropped > 0 &&
                      ` ${result.dropped} line(s) fell entirely before zero and were removed.`}
                  </p>
                )}

                <div className="mt-3">
                  <Timeline before={cues} after={result.cues} />
                </div>

                <div
                  className="mt-4 overflow-x-auto"
                  tabIndex={0}
                  role="region"
                  aria-label="Before and after table"
                >
                  <table className="w-full min-w-[34rem] border-collapse text-sm">
                    <caption className="sr-only">Selected lines before and after</caption>
                    <thead>
                      <tr className="border-b border-[var(--border-strong)] text-left text-[var(--text-muted)]">
                        <th scope="col" className="py-2 pr-3 font-medium">
                          #
                        </th>
                        <th scope="col" className="py-2 pr-3 font-medium">
                          Before
                        </th>
                        <th scope="col" className="py-2 pr-3 font-medium">
                          After
                        </th>
                        <th scope="col" className="py-2 font-medium">
                          Line
                        </th>
                      </tr>
                    </thead>
                    <tbody className="font-mono tnum">
                      {preview.map((i) => {
                        const before = cues[i];
                        if (!before) return null;
                        const after = plan.error
                          ? before
                          : applyMap([before], plan.map).cues[0];
                        return (
                          <tr key={i} className="border-b border-[var(--border)]">
                            <td className="py-2 pr-3 text-[var(--text-faint)]">{i + 1}</td>
                            <td className="py-2 pr-3 text-[var(--text-muted)]">
                              {formatTimecode(before.start)}
                            </td>
                            <td className="py-2 pr-3 font-semibold text-[var(--accent)]">
                              {after ? formatTimecode(after.start) : 'removed'}
                            </td>
                            <td className="py-2 font-sans text-[var(--text-muted)]">
                              {before.text.replace(/\s+/g, ' ').slice(0, 36)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <fieldset className="flex items-center gap-3">
                    <legend className="sr-only">Output format</legend>
                    {(['srt', 'vtt'] as const).map((f) => (
                      <label key={f} className="flex min-h-11 items-center gap-2 text-sm">
                        <input
                          type="radio"
                          name="fmt"
                          checked={outFormat === f}
                          onChange={() => setFormat(f)}
                        />
                        .{f}
                      </label>
                    ))}
                  </fieldset>
                  <button
                    type="button"
                    className={btnPrimary}
                    onClick={download}
                    disabled={result.cues.length === 0}
                  >
                    Download {outName}
                  </button>
                  <button
                    type="button"
                    className={btn}
                    onClick={() => void copy()}
                    disabled={result.cues.length === 0}
                  >
                    {copied ? 'Copied' : 'Copy text'}
                  </button>
                </div>
              </section>
            </>
          )}
        </main>

        <footer className="mt-12 border-t border-[var(--border)] py-6 text-sm text-[var(--text-faint)]">
          <p>
            Runs entirely in your browser — your file is never uploaded. Text is read as UTF-8;
            formatting tags are kept as they are.{' '}
            <a
              className="underline decoration-[var(--border-strong)] underline-offset-2 hover:text-[var(--text)]"
              href="https://github.com/oliverinhalo/retime"
            >
              Source
            </a>
          </p>
        </footer>
      </div>
    </>
  );
}
