# Week 49 — Wordpace

Live: https://wordpace-76x.pages.dev · Repo: oliverinhalo/wordpace. Queue and inbox empty; own choice from the idea bank ("Word count by deadline", category `writing-tool`, never shipped; recent categories calculator, generator, editor).

## Selection
Deviation from Phases 1–2: no fresh 40-candidate pass and no 8-way scoring table (same shortcut as the last two runs, still a gap). The idea was picked from the existing bank for its category novelty and daily repeat use.

## Built
Pace engine (writing days, rest days, quota re-derived from the log, ahead/behind, 14-day projection), versioned store with corrupt-data recovery, setup form, dashboard with ring, 14-day strip, undo, edit, start over, service worker for offline. 33 unit tests plus app tests, 9 e2e incl. axe in light and dark, mobile and desktop.

## QA (foreground qa agent)
Found and fixed: no visible focus on rest-day chips, no offline reload (no service worker), 320px overflow from an unbroken long title, title length mismatch (200 vs 120), lenient number parsing (`1,5` became 15), stale "today" after midnight (now a 60s refresh).
Not fixed: two tabs on one plan are last-write-wins.

## What broke
Quality gate: dark `--text-faint` contrast (fixed the token, not the test), lint non-null assertions. `wordpace.pages.dev` was already someone else's site, so the host chose `wordpace-76x.pages.dev`. Canonical URLs were corrected and the app republished.

## Cut / known gaps
Multi-tab merge, multiple projects, Lighthouse not measured, the finished state was not driven by QA.

## Score: 7/10
Works, tested, verified live including offline reload in production. Would do differently: run the real ideation pass, and derive canonical URLs from the actual host.
