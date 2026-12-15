# Sleep Ledger

Log your nights; see how much sleep you owe and the earliest realistic date you are back to even.

**[Open the app →](https://sleep-ledger-el9.pages.dev)**

No account. No tracking. Nothing leaves your browser.

---

## What it does

Type how long you slept ("6h30", "6:30", "6.5" or "390") and Sleep Ledger keeps a running balance over the last 14 days. It shows the sleep you owe, a bar strip of each night against your need, a ledger table with the balance after every night, and the earliest date you are even if you sleep a set amount extra each night. Export the lot as CSV.

## Why it exists

Shift workers and new parents lose sleep in uneven chunks. Sleep apps want a wearable, an account or a subscription; a spreadsheet works but nobody keeps it up. This takes ten seconds a morning and keeps everything on your device.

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

Nights are keyed by wake date. Walking the 14-day window oldest to newest, `balance = max(0, balance + need − slept)`; days you did not log are skipped, never assumed, and oversleeping clears debt but cannot build a credit. Recovery is `ceil(debt / extra)` nights from today. See `src/lib/debt.ts` and `docs/SPEC.md`. This is arithmetic on your own numbers, not medical advice.

Everything runs client-side. State is persisted to `localStorage` through a
versioned store that migrates old data and recovers from corrupt data rather
than failing — see `src/lib/storage.ts`.

## Roadmap

- Several people or profiles
- Import from other sleep trackers
- A longer history view

## Licence

MIT — see [LICENSE](./LICENSE).

---

Built by the [weekly app factory](https://github.com/oliverinhalo/Claude).
