# Sleep Ledger — specification

## The sentence

**Sleep Ledger** helps **a shift worker or new parent** do **a running tally of how many hours of sleep they owe, and the earliest realistic night they are back to even** in **ten seconds a morning**, without **a spreadsheet or a sleep app that wants an account, a wearable and a subscription**.

## The core loop

1. Open the page. Pick the morning (defaults to today) and type how long you slept ("6h30", "6:30", "6.5", "390").
2. Press Enter (or "Log it"). The night lands in the ledger.
3. The headline updates: hours behind, and the date you are back to even.
4. Scan the 14-night strip: bars against your need line.
5. Read the ledger table: each night's difference and the running balance.
6. Fix a wrong night (edit / remove) from the table.
7. Change your assumptions (nightly need, extra sleep you can realistically bank) and watch the date move.
8. Export the ledger as CSV.

## Debt model (the product)

- Nights are keyed by the **wake date** (`YYYY-MM-DD`, local time). One entry per date, in minutes.
- Window: the last 14 days ending today (inclusive). Older nights age out.
- Walk the window oldest to newest. Unlogged days are skipped, never assumed. Balance starts at 0.
  `balance = max(0, balance + need - slept)`. Oversleeping repays debt but cannot create a credit: you cannot bank sleep in advance.
- Debt = final balance.
- Recovery: `nights = ceil(debt / extra)`, where `extra` is the extra sleep per night the person can realistically manage (default 60 min). Earliest even date = today + nights (wake date). Debt 0 means "even now".
- Stated plainly in the app: this is arithmetic on your own numbers, not medical advice.

## Out of scope

- Wearables, sleep stages, bedtime/wake-time tracking, sleep quality scores.
- Accounts, sync, cloud, notifications, reminders.
- Naps as a separate concept (include them in the night's total).
- Medical claims, diagnosis, "ideal" sleep prescriptions beyond a user-set need.
- Multiple people, charts beyond 14 nights, history older than the window beyond storage.
- Importing from other apps.

## Acceptance criteria

1. With no stored data, the page shows an empty state with a primary "Try an example week" button and the log form.
2. Logging "6h30" for today adds a row showing 6h 30m.
3. Duration parser accepts `6h30`, `6h 30m`, `6:30`, `6.5`, `6,5`, `390`, `7h`, `45m`; rejects empty, `0`, negatives, `abc`, and anything over 16h; `1,5,3` is rejected.
4. Debt with need 8h and nights 6h, 7h, 9h (chronological) is 2h (balance 2h → 3h → 2h).
5. Oversleep never produces negative debt; 12h after 1h debt gives 0.
6. Unlogged days do not add debt.
7. Nights older than 14 days do not count.
8. Recovery date for debt 3h at 60 min/night is today + 3; debt 0 gives "even now".
9. Logging a date that already has an entry replaces it (one entry per date).
10. Future dates cannot be logged.
11. Edit and remove work from the ledger table; removal can be undone.
12. Changing need or extra persists and recomputes the headline.
13. CSV export has header `date,minutes,hours` and one row per logged night, oldest first.
14. Corrupt stored data yields the empty state plus a visible notice, not a crash.
15. Whole core loop is keyboard-operable; focus is visible; axe finds no serious violations in light and dark.
16. No horizontal scroll at 320px.
17. Works offline after first load (service worker).

## Data model

`localStorage` key `sleep-ledger:state`, version 1 envelope:
`{ needMin: number (240..720), extraMin: number (15..180), nights: { [date]: minutes (1..960) }, example: boolean }`.
Invalid shape, out-of-range value, or malformed date key → whole state rejected → fallback defaults + "recovered" notice. `example: true` marks seeded data so it is clearly labelled and replaced by the first real entry's confirmation ("Clear example").

## The four states

| State   | Behaviour                                                                                                                                                  |
| ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Empty   | Headline reads "Nothing logged yet." Button "Try an example week" fills a realistic week (marked as example). Form is ready.                               |
| Error   | Inline validation message under the field (e.g. "Try 6h30, 6:30 or 6.5"). Corrupt storage: notice "Your saved data couldn't be read, so we started fresh." |
| Slow    | Everything is local and synchronous; there is no spinner. The only async piece is the service worker, which never blocks.                                  |
| Offline | Fully functional. Footer notes it. Service worker caches the shell.                                                                                        |
