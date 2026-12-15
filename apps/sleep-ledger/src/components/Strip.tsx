import type { LedgerRow } from '../lib/debt';
import { formatDay } from '../lib/dates';
import { formatDuration } from '../lib/debt';

interface Props {
  rows: LedgerRow[];
  needMin: number;
}

const W = 560;
const H = 140;
const PAD_TOP = 8;
const PAD_BOTTOM = 20;

/** Fourteen nights as bars against the need line. Decorative: the table below is the accessible version. */
export function Strip({ rows, needMin }: Props) {
  const max = Math.max(needMin * 1.25, ...rows.map((r) => r.slept ?? 0));
  const plotH = H - PAD_TOP - PAD_BOTTOM;
  const y = (m: number) => PAD_TOP + plotH - (m / max) * plotH;
  const slot = W / rows.length;
  const logged = rows.filter((r) => r.slept !== null);
  const firstRow = rows[0];
  const lastRow = rows[rows.length - 1];
  const short = logged.filter((r) => (r.shortBy ?? 0) > 0).length;

  return (
    <figure className="m-0">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full"
        aria-hidden="true"
        focusable="false"
        data-testid="strip"
      >
        <line
          x1="0"
          x2={W}
          y1={y(needMin)}
          y2={y(needMin)}
          stroke="var(--text-faint)"
          strokeDasharray="4 4"
          strokeWidth="1"
        />
        {rows.map((r, i) => {
          const x = i * slot + slot * 0.18;
          const w = slot * 0.64;
          const isToday = i === rows.length - 1;
          return (
            <g key={r.date}>
              {r.slept === null ? (
                <rect x={x} y={y(0) - 2} width={w} height={2} fill="var(--border-strong)" />
              ) : (
                <rect
                  x={x}
                  y={y(r.slept)}
                  width={w}
                  height={y(0) - y(r.slept)}
                  rx="2"
                  fill={(r.shortBy ?? 0) > 0 ? 'var(--warn)' : 'var(--accent)'}
                />
              )}
              <text
                x={x + w / 2}
                y={H - 6}
                textAnchor="middle"
                fontSize="10"
                fill="var(--text-faint)"
                fontWeight={isToday ? 700 : 400}
              >
                {Number(r.date.slice(8))}
              </text>
            </g>
          );
        })}
      </svg>
      <figcaption className="mt-1 text-[length:var(--t-sm)] text-[var(--text-faint)]">
        {logged.length === 0
          ? 'The last 14 nights, against your need of '
          : `${short} of ${logged.length} logged nights short. Dashed line: your need of `}
        {formatDuration(needMin)}.
        {firstRow &&
          lastRow &&
          ` ${formatDay(firstRow.date, false)} to ${formatDay(lastRow.date, false)}.`}
      </figcaption>
    </figure>
  );
}
