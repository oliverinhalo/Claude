import { formatTimecode, parseCueTime } from './time';

export type SubFormat = 'srt' | 'vtt';

export interface Cue {
  start: number;
  end: number;
  text: string;
  id?: string;
  settings?: string;
}

export interface ParsedFile {
  format: SubFormat;
  cues: Cue[];
  skipped: number;
}

export class ParseError extends Error {}

const TIMING = /^\s*([\d:.,]+)\s*-->\s*([\d:.,]+)\s*(.*)$/;

/** Parse an SRT or VTT document. Tolerant of BOMs, CRLF, missing indexes and junk blocks. */
export function parseSubtitles(input: string): ParsedFile {
  const text = input.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const format: SubFormat = /^\s*WEBVTT/.test(text) ? 'vtt' : 'srt';
  const blocks = text.split(/\n{2,}/);
  const cues: Cue[] = [];
  let skipped = 0;

  for (const block of blocks) {
    const lines = block.split('\n').filter((_, i, a) => !(i === a.length - 1 && _ === ''));
    const ti = lines.findIndex((l) => l.includes('-->'));
    const timingLine = lines[ti];
    if (ti === -1 || timingLine === undefined) {
      if (block.trim() && !/^\s*(WEBVTT|NOTE|STYLE|REGION)/.test(block)) skipped++;
      continue;
    }
    const m = TIMING.exec(timingLine);
    const start = parseCueTime(m?.[1] ?? '');
    const end = parseCueTime(m?.[2] ?? '');
    if (!m || start === null || end === null) {
      skipped++;
      continue;
    }
    const id = ti > 0 ? lines[ti - 1]?.trim() : undefined;
    const cue: Cue = { start, end, text: lines.slice(ti + 1).join('\n') };
    if (format === 'vtt' && id && !/^\d+$/.test(id)) cue.id = id;
    const settings = (m[3] ?? '').trim();
    if (format === 'vtt' && settings) cue.settings = settings;
    cues.push(cue);
  }

  if (cues.length === 0) {
    throw new ParseError('No timestamps found — is this an .srt or .vtt file?');
  }
  return { format, cues, skipped };
}

export function serializeSubtitles(cues: Cue[], format: SubFormat): string {
  const sep = format === 'srt' ? ',' : '.';
  const body = cues
    .map((c, i) => {
      const timing = `${formatTimecode(c.start, sep)} --> ${formatTimecode(c.end, sep)}`;
      if (format === 'srt') return `${i + 1}\n${timing}\n${c.text}`;
      const settings = c.settings ? ` ${c.settings}` : '';
      return `${c.id ? `${c.id}\n` : ''}${timing}${settings}\n${c.text}`;
    })
    .join('\n\n');
  return format === 'vtt' ? `WEBVTT\n\n${body}\n` : `${body}\n`;
}
