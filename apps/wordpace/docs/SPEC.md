# Wordpace — specification

## The sentence

**Wordpace** helps **a writer with a deadline** (NaNoWriMo, a thesis, a manuscript) **know exactly how many words to write today** in **ten seconds**, without **redoing the spreadsheet maths every evening**.

## The core loop

1. Open the page. Today's number is the first thing on screen.
2. First run: set a title, a word target, a deadline, optional words already written, and rest days.
3. Type the words you just wrote and press Enter. The number and ring update.
4. Tomorrow's number is recalculated from what is actually left — behind means a higher number, ahead means a lower one.
5. Mistyped? Undo the last entry.
6. Edit the plan, or start a new one.

## Second feature

Projected finish date at your recent pace, and ahead/behind versus an even plan.

## Out of scope

- Accounts, sync, cloud backup. Data lives in this browser.
- Several projects at once. One plan at a time.
- Streak gamification, badges, reminders, notifications.
- Counting words in text (a writer brings the number from their editor).
- Export/import files; charts beyond the 14-day strip.

## Acceptance criteria

1. With no stored plan, the setup form shows and has focus-reachable fields for title, target, deadline, already written, rest days.
2. Submitting target 50000, deadline 30 days out, no rest days, shows a today quota of `ceil(50000/30)` = 1667.
3. Logging words reduces "left today" and raises the ring; at or above quota it reads "Done for today".
4. Skipping a day increases the next day's quota (quota = ceil(remaining before today / writing days left including today)).
5. Rest days are excluded from the count of writing days; on a rest day the app says so and shows the next writing day's number.
6. Past the deadline with words remaining shows an overdue state with words outstanding; reaching the target shows a finished state.
7. Undo removes only the latest entry. Negative entries are allowed to correct mistakes but the day total never drops below 0.
8. Invalid setup (target <= 0, deadline before start, target over 10 million) shows an inline error and saves nothing.
9. Reload preserves the plan and log. Corrupt storage falls back to the setup form with a notice, not a crash.
10. The whole loop works by keyboard; no axe serious/critical violations in light and dark; no horizontal scroll at 320px.

## Data model

`localStorage["wordpace:state"]`, versioned envelope. `Plan { title, target, baseline, start, deadline, rest: number[] (0=Sun..6=Sat) , log: Entry[] }`, `Entry { id, date: YYYY-MM-DD, words }`. Dates are local calendar days stored as strings. Absent → setup. Corrupt/invalid → fallback to setup with "recovered" notice.

## The four states

| State   | Behaviour                                                                                                     |
| ------- | ------------------------------------------------------------------------------------------------------------- |
| Empty   | Setup form with a sensible default (30 days, 50,000 words) pre-filled so it can be submitted in one keypress. |
| Error   | Inline field-level messages; storage-failure banner says progress will not survive closing the tab.           |
| Slow    | Everything is synchronous and local; nothing to wait for.                                                     |
| Offline | Works fully offline after first load; no network calls at all.                                                |

## The one thing that must be excellent

The number: large, correct, and re-derived from the log every time, never stored.
