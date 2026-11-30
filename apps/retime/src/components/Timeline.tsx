import type { Cue } from '../lib/subtitles';

/** Film-leader strip: each cue is a tick. Faint row = before, accent row = after. */
export function Timeline({ before, after }: { before: Cue[]; after: Cue[] }) {
  // A loop, not Math.max(...spread): spreading 100k+ cues overflows the call stack.
  let max = 1;
  for (const c of before) if (c.end > max) max = c.end;
  for (const c of after) if (c.end > max) max = c.end;
  const tick = (c: Cue, y: number, cls: string, i: number) => (
    <rect
      key={`${cls}${i}`}
      x={(c.start / max) * 1000}
      y={y}
      width={Math.max(1.5, ((c.end - c.start) / max) * 1000)}
      height={14}
      className={cls}
    />
  );
  return (
    <figure className="m-0">
      <svg
        viewBox="0 0 1000 40"
        preserveAspectRatio="none"
        role="img"
        aria-label={`Timeline of ${before.length} lines before and ${after.length} after the fix`}
        className="h-10 w-full rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface-sunken)]"
      >
        <style>{`.tl-b{fill:var(--text-faint);opacity:.55}.tl-a{fill:var(--accent)}`}</style>
        {before.map((c, i) => tick(c, 4, 'tl-b', i))}
        {after.map((c, i) => tick(c, 22, 'tl-a', i))}
      </svg>
      <figcaption className="mt-1 flex gap-4 text-xs text-[var(--text-muted)]">
        <span>▬ before (top)</span>
        <span className="text-[var(--accent)]">▬ after (bottom)</span>
      </figcaption>
    </figure>
  );
}
