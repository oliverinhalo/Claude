# Week 46 — AI Detector

Live: https://ai-detector-5ir.pages.dev · Brief: queue item `q_uhflkdi4`, issue #7. Phases 1–2 skipped (queue decides).

## Built
Four in-browser detectors (rhythm, stock phrasing, formal register, personal voice) blended and smoothed into per-sentence probabilities; overall 0–100 score; three-strength highlighting; sensitivity slider; `n`/`p` navigation with reasons; .docx/.odt/.txt/.md/.html/.rtf input up to 100 MB via a dependency-free zip reader; overlapping 1,500-word sections (150 overlap) with progress and cancel. 78,600 words analyse in ~0.14 s in Node; QA saw 50k words in ~0.3 s in Chromium.

## Must-haves
Detect AI, large documents, highlight lines — all built.

## Deviations from the notes (said on issue #7 before building)
- "Use pre-made detectors": not done. Hosted detector APIs bill and would upload student text; the ensemble is my own heuristics, **not a trained model**. A transformers.js model is listed on the roadmap.
- "If it passes this, Turnitin should also pass": cannot be promised and the app says so. Accuracy was only checked on two hand-written samples, not a benchmark. Expect false positives on formal and non-native writing.

## QA
Foreground qa agent: 12/12 criteria pass. Fixed: duplicate tab stop, offline-reload claim reworded. Not covered: a 100,000-word browser run, >100 MB file. PDF unsupported.

## What broke
Playwright browser was missing (installed); publish chose `ai-detector-5ir.pages.dev`, so canonical/OG/sitemap were fixed and republished; one staging push was rejected and retried.

## Score: 6/10
Polished, private and fast, but detection quality is unvalidated heuristics. Lighthouse not measured. Would do differently: benchmark against labelled human/AI text before shipping, and add a real model.

## Follow-up run (2026-11-10, CONTINUE mode)
Lighthouse measured against live URLs (mobile default): ai-detector 100/100/100/100 (perf/a11y/best-practices/SEO); crumb-clock 100/100/100/100. The "Lighthouse not measured" gap above is closed.
Remaining gap, not attempted: detection quality is unvalidated heuristics. Closing it needs a labelled human/AI corpus and a transformers.js model, which is a multi-run job and not something to rush. Left on the roadmap; score stays 6.

## Accuracy run (2026-11-10, owner request: "more accurate and reliable")
Added a fifth detector (Specificity: no figures/names/quotes), ~10 more stock-phrase patterns, reweighted, and a "style-only" guard: a high score with no stock phrasing is capped at Mixed with an on-screen explanation. Built a 39-passage hand-written labelled corpus (`eval/corpus.ts`, `eval/run.ts`) and a regression test (`benchmark.test.ts`).
Before (29 passages): AUC 0.981 but 1 human flagged Likely AI, 1 casual AI missed; tune accuracy 0.88.
After: tune AUC 1.00, holdout 0.97, **blind (10 passages written after tuning) AUC 0.84, accuracy 0.70, 0/5 humans flagged, 2/5 AI missed**. Tune/holdout numbers are optimistic (I saw them while tuning). The corpus is authored by me, not real-world text, so none of this validates real accuracy. Gate 9/9; live verified (verify-live all green).
Still not done: a trained model; real labelled data. Score stays 6 — fewer false accusations, still heuristics.

## Continue run (2026-12-19)
Inbox empty, queue empty, no in-progress checkpoint. Lowest-scored app is ai-detector (6); its remaining gap needs real labelled data and a trained model, a multi-run job that should not be rushed. Nothing further changed.
