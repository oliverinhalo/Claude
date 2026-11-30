import { describe, expect, it } from 'vitest';
import { parseSubtitles, serializeSubtitles, ParseError } from './subtitles';
import { formatTimecode, parseHuman, parseCueTime } from './time';
import { applyMap, fpsMap, shiftMap, twoPointMap } from './transform';

const SRT =
  '﻿1\r\n00:00:01,000 --> 00:00:03,500\r\nHello\r\nthere\r\n\r\n2\r\n00:01:00,250 --> 00:01:02,000\r\nBye\r\n';

function at<T>(a: T[], i: number): T {
  const v = a[i];
  if (v === undefined) throw new Error(`no item ${i}`);
  return v;
}

describe('parse', () => {
  it('reads SRT with BOM, CRLF and multi-line text', () => {
    const p = parseSubtitles(SRT);
    expect(p.format).toBe('srt');
    expect(p.cues).toEqual([
      { start: 1000, end: 3500, text: 'Hello\nthere' },
      { start: 60250, end: 62000, text: 'Bye' },
    ]);
  });
  it('reads SRT with missing indexes', () => {
    expect(parseSubtitles('00:00:01,000 --> 00:00:02,000\nA').cues).toHaveLength(1);
  });
  it('reads VTT with header, NOTE, ids, settings and short timecodes', () => {
    const p = parseSubtitles(
      'WEBVTT\n\nNOTE hi\n\nintro\n00:01.000 --> 00:02.500 align:start\nHi\n\nSTYLE\n::cue{}\n\n00:03.000 --> 00:04.000\nYo',
    );
    expect(p.format).toBe('vtt');
    expect(p.cues[0]).toEqual({
      start: 1000,
      end: 2500,
      text: 'Hi',
      id: 'intro',
      settings: 'align:start',
    });
    expect(at(p.cues, 1).start).toBe(3000);
    expect(p.skipped).toBe(0);
  });
  it('rejects text with no timestamps', () => {
    expect(() => parseSubtitles('just words')).toThrow(ParseError);
    expect(() => parseSubtitles('')).toThrow(ParseError);
  });
  it('counts malformed blocks as skipped', () => {
    const p = parseSubtitles('1\n00:00:01,000 --> 00:00:02,000\nA\n\n2\n99:xx --> nope\nB');
    expect(p.cues).toHaveLength(1);
    expect(p.skipped).toBe(1);
  });
  it('round-trips both formats and converts between them', () => {
    const { cues } = parseSubtitles(SRT);
    expect(parseSubtitles(serializeSubtitles(cues, 'srt')).cues).toEqual(cues);
    const vtt = serializeSubtitles(cues, 'vtt');
    expect(vtt.startsWith('WEBVTT\n\n')).toBe(true);
    expect(vtt).toContain('00:00:01.000 --> 00:00:03.500');
    expect(parseSubtitles(vtt).cues).toEqual(cues);
  });
});

describe('time', () => {
  it('formats and parses timecodes', () => {
    expect(formatTimecode(3_723_004)).toBe('01:02:03,004');
    expect(formatTimecode(-5)).toBe('00:00:00,000');
    expect(parseCueTime('01:02:03,004')).toBe(3_723_004);
    expect(parseCueTime('02:03.5')).toBe(123_500);
    expect(parseCueTime('abc')).toBeNull();
  });
  it.each([
    ['+1.5', 1500],
    ['-2s', -2000],
    ['1500ms', 1500],
    ['-0:00:02,500', -2500],
    ['1:02:03.5', 3_723_500],
    ['  12 ', 12000],
  ])('parseHuman(%s)', (raw, want) => expect(parseHuman(raw)).toBe(want));
  it.each(['', 'soon', '1:2:3:4', '1::2', '--1'])('parseHuman rejects %j', (raw) =>
    expect(parseHuman(raw)).toBeNull(),
  );
});

describe('transform', () => {
  const cues = parseSubtitles(SRT).cues;
  it('shifts exactly', () => {
    const r = applyMap(cues, shiftMap(1500));
    expect(r.cues.map((c) => c.start)).toEqual([2500, 61750]);
    expect(at(r.cues, 0).text).toBe('Hello\nthere');
  });
  it('two-point sync maps anchors exactly and scales between', () => {
    const m = twoPointMap([1000, 2000], [60250, 120500]);
    if (!m.ok) throw new Error(m.error);
    const r = applyMap(cues, m.map);
    expect(at(r.cues, 0).start).toBe(2000);
    expect(at(r.cues, 1).start).toBe(120500);
  });
  it('rejects bad anchors', () => {
    expect(twoPointMap([5, 1], [5, 9]).ok).toBe(false);
    expect(twoPointMap([1, 9], [5, 2]).ok).toBe(false);
  });
  it('converts frame rate and no-ops when equal', () => {
    const m = fpsMap(23.976, 25);
    if (!m.ok) throw new Error();
    expect(m.map.factor).toBeCloseTo(0.95904, 4);
    const same = fpsMap(25, 25);
    if (!same.ok) throw new Error();
    expect(applyMap(cues, same.map).cues).toEqual(cues);
    expect(fpsMap(0, 25).ok).toBe(false);
  });
  it('clamps and drops cues pushed below zero', () => {
    const r = applyMap(cues, shiftMap(-2000));
    expect(r.clamped).toBe(1);
    expect(at(r.cues, 0).start).toBe(0);
    expect(at(r.cues, 0).end).toBe(1500);
    const d = applyMap(cues, shiftMap(-4000));
    expect(d.dropped).toBe(1);
    expect(d.cues).toHaveLength(1);
  });
});

describe('QA regressions', () => {
  it('keeps numeric VTT cue ids through a round trip', () => {
    const src = 'WEBVTT\n\n7\n00:01.000 --> 00:02.000 align:start\nHi\n';
    const p = parseSubtitles(src);
    expect(p.cues[0]?.id).toBe('7');
    expect(parseSubtitles(serializeSubtitles(p.cues, 'vtt')).cues).toEqual(p.cues);
  });
  it('treats a comma as a decimal separator in plain numbers', () => {
    expect(parseHuman('1,5')).toBe(1500);
    expect(parseHuman('-2,5s')).toBe(-2500);
  });
  it('round-trips hours beyond 999', () => {
    const cues = [{ start: 4_000_000_000, end: 4_000_001_000, text: 'x' }];
    expect(parseSubtitles(serializeSubtitles(cues, 'srt')).cues).toEqual(cues);
  });
  it('rejects two anchors set to the same time', () => {
    const r = twoPointMap([1000, 5000], [9000, 5000]);
    expect(r.ok).toBe(false);
  });
});
