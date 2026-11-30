# Week 48 — Retime

Live: https://retime-elk.pages.dev · Repo: oliverinhalo/retime. Queue and inbox empty; own choice from the idea bank ("Subtitle resync", category `editor`, never shipped; recent categories generator, planner, calculator).

## Selection
Deviation from Phases 1–2: no fresh 40-candidate pass and no 8-way scoring table (same shortcut as the previous run — still a gap). Informal rubric ≈ 66/90: ten-second value 5 (sample preloaded), one-run 5, repeat use 2, zero cost 5, findable 5 ("fix subtitle sync"), sellable 2, underserved 3, shareable 3, technical core 3. Above 55.

## Built
.srt/.vtt parse (BOM, CRLF, VTT ids/settings/NOTE/STYLE), three fixes expressed as one linear map (shift, two-point sync with stretch, frame-rate), clamp/drop reporting, SRT↔VTT conversion, timeline strip, before/after table, download/copy, prefs persisted with corrupt-data recovery. Tests: 40+ unit, 7 e2e incl. axe in light/dark.

## QA (foreground qa agent)
Found and fixed: page crash on ~110k-cue files (Math.max spread), numeric VTT ids dropped, wrong line shown in sync picker on big files, comma decimals / misleading anchor error, hours ≥1000 failed to re-parse, missing Clear button promised by spec.

## What broke
Hidden file input lacked a label (axe critical); scrollable table needed focus (axe serious); `retime.pages.dev` was already someone else's site, so the host chose `retime-elk.pages.dev` — canonical/OG/robots URLs were wrong at first publish and corrected in a republish.

## Cut / known gaps
Sync line picker lists only the first 2000 lines plus current choice; UTF-8 only (no charset detection); Lighthouse not yet measured; offline and full keyboard path not hand-verified by QA.

## Score: 7/10
Works, tested, verified live incl. a production download. Would do differently: run the real ideation pass, and have the scaffold derive canonical URLs from the actual host.
