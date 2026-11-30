# Retime — specification

## The sentence

**Retime** helps **someone whose downloaded subtitles drift out of step with their video** fix **the timing of an .srt/.vtt file** in **under a minute**, without **uploading the file to a sketchy site or installing desktop software**.

## The core loop

1. Open the page. A sample file is already loaded, so the result is visible with zero input.
2. Drop, pick or paste your own `.srt` / `.vtt` file.
3. Choose a fix: **Shift** (everything is early/late by a constant), **Sync two points** (it starts fine and drifts: say when line A and line B really appear), or **Frame rate** (23.976 ↔ 25 ↔ 24 ↔ 29.97).
4. See before → after for the first and last lines and a timeline strip; warnings if cues would go below 0.
5. Download as SRT or VTT (or copy).

## Out of scope

Audio waveform sync, video playback, auto-sync by speech recognition, translation, text editing, ASS/SSA/SUB, multiple files, accounts, upload of any kind.

## Acceptance criteria

1. Parses SRT (comma ms, BOM, CRLF, missing/odd indexes, multi-line text) and VTT (header, NOTE/STYLE blocks, cue ids, settings, short `mm:ss.mmm` form).
2. Shift by a signed amount moves every cue by exactly that many ms; accepts `+1.5`, `-2s`, `1500ms`, `-0:00:02,500`.
3. Two-point sync maps the chosen cue starts to the entered times exactly and scales all others linearly; identical or reversed anchors are rejected with a message.
4. Frame-rate conversion multiplies by from/to; same-to-same is a no-op.
5. Cues pushed below 0 are clamped (start) or dropped (end ≤ 0) and the count is reported.
6. Output SRT/VTT re-parses to the same cues (round trip); converting formats works.
7. Download filename keeps the original name with `.retimed`.
8. Sample loaded on first visit; a malformed file shows an error naming what is wrong and keeps the previous file.
9. Whole loop operable by keyboard; no network requests after load; works offline.

## Data model

`Cue { start: number; end: number; text: string; id?: string; settings?: string }` (ms). Saved to localStorage: chosen mode and last-used values only — never the file. Corrupt storage falls back to defaults.

## The four states

| State   | Behaviour                                                                                  |
| ------- | ------------------------------------------------------------------------------------------ |
| Empty   | Never empty: sample loaded. "Clear" returns to a drop zone with the sample button.          |
| Error   | Inline message: "No timestamps found — is this an .srt or .vtt?" Previous file is kept.     |
| Slow    | Everything is synchronous and local; 20,000-cue files transform within a frame budget.      |
| Offline | Nothing ever touches the network; the page works offline once loaded.                       |
