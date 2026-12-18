# Week 51 — Sleep Ledger

Live: https://sleep-ledger-el9.pages.dev · Repo: oliverinhalo/sleep-ledger. Queue and inbox empty; own choice from the idea bank ("Sleep debt", `health-tool`, a category never shipped).

## Selection
Deviation from Phases 1–2, again: no fresh 40-candidate pass and no 8-way scoring table. Chosen from the bank for category novelty (last five: planner, calculator, generator, editor, writing-tool) and daily repeat use. The ideation debt noted in the wordpace report is still owed.

## Built
Debt model (14-day window, running balance floored at zero, unlogged days skipped, recovery = ceil(debt/extra)), forgiving duration parser, versioned store with corrupt-data recovery and cross-tab adoption, log form, 14-night bar strip, ledger table with running balance, edit/remove/undo, assumptions, CSV export, example week, offline service worker, rendered OG image. 89 unit tests, 24 e2e incl. axe in light/dark with data.

## QA (foreground qa agent)
All 17 criteria pass. Fixed: `6:75` / `6h70` were accepted as 7h15 / 7h10; dates older than the 14-night window were silently stored. Open (cosmetic): form keeps its prefill after Edit then Remove; bare `0.5` reads as 30 minutes.

## What broke
Gate: Playwright browser missing on the runner (installed it); real 320px page overflow from sr-only spans in the table (fixed with a relative, focusable scroll region); format. Canonical URLs corrected to the real host `sleep-ledger-el9.pages.dev` and republished. No gate was weakened.

## Cut / gaps
Lighthouse not measured; pm/architect review agents not run (spec was small); multiple people; history beyond 14 nights. The table scrolls sideways at 320px rather than reflowing.

## Score: 7/10
Works, tested, verified live (core loop driven in production). Would do differently: run the real ideation pass, measure Lighthouse, reflow the table on mobile.

## Follow-up run (2026-12-16, CONTINUE mode)
Lighthouse measured against the live URL (mobile default): 100/100/100/100. That gap is closed.
Fixed the open "form keeps its prefill after Edit then Remove" bug (`LogForm.forget`, with a regression test). Bare `0.5` reading as 30 minutes is the documented decimal-hours format, so I left it. Gate 9/9. Still open: table scrolls sideways at 320px; the ideation debt.

## Follow-up run 2 (2026-12-16, CONTINUE mode)
Table now fits at 320px without sideways scrolling: "Vs need" column is hidden below `sm` (the Owed balance and Slept still show) and row actions stack. Gate 9/9. Ideation debt still owed.

## Follow-up run (2026-12-18, CONTINUE mode)
Inbox and queue empty, no interrupted run. Latest app (sleep-ledger) has its ladder climbed; lowest score (ai-detector, 6) is blocked on a trained model and real labelled data, a multi-run job. No changes made. Remaining debt: the 40-candidate ideation pass before the next new app.
