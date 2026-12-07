# Wordpace

Set a word target and a deadline; get today's number, recalculated every time you write.

**[Open the app →](https://wordpace.pages.dev)**

No account. No tracking. Nothing leaves your browser.

---

## What it does

Enter a target, a deadline and any rest days. Wordpace shows how many words to write today. Log what you wrote and tomorrow's number adjusts: behind raises it, ahead lowers it. It also shows your projected finish date and how far ahead or behind an even plan you are.

## Why it exists

Writers on a deadline (NaNoWriMo, a thesis, a manuscript) usually redo the spreadsheet arithmetic each evening. Wordpace does it for you, with nothing to sign up for. Your plan stays in your browser's localStorage, and the app works offline after the first load.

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
