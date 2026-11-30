# Retime

Fix out-of-sync subtitles: shift, stretch and re-time an .srt or .vtt file in your browser, nothing uploaded.

**[Open the app →](https://retime-elk.pages.dev)**

No account. No tracking. Nothing leaves your browser.

---

## What it does

Retime fixes subtitle timing. Drop in an `.srt` or `.vtt`, then either **shift** everything by a constant, **sync two points** (say when two lines really appear and every other line is stretched to fit), or **convert the frame rate** (23.976 ↔ 25 etc). Check the before/after table and timeline, then download as SRT or VTT. Lines pushed below zero are clamped or dropped, and you are told how many.

## Why it exists

Downloaded subtitles are rarely in step with your copy of the film. The usual fixes are desktop software or upload sites. Retime does it locally: the file never leaves your device, and it works offline once loaded.

## Running it locally

```bash
npm install
npm run dev
```

| Command             | What it does                       |
| ------------------- | ---------------------------------- |
| `npm run dev`       | Development server                 |
| `npm run build`     | Production build into `dist/`      |
| `npm test`          | Unit tests                         |
| `npm run test:e2e`  | End-to-end and accessibility tests |
| `npm run typecheck` | Type checking                      |
| `npm run lint`      | Lint                               |
| `npm run budget`    | Bundle size budget                 |

## How it works

<!-- Replace: the interesting mechanism, if there is one. -->

Everything runs client-side. State is persisted to `localStorage` through a
versioned store that migrates old data and recovers from corrupt data rather
than failing — see `src/lib/storage.ts`.

## Roadmap

<!-- Replace: what a heavier user would want next. -->

## Licence

MIT — see [LICENSE](./LICENSE).

---

Built by the [weekly app factory](https://github.com/oliverinhalo/Claude).
