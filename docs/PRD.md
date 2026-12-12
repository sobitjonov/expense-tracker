# Expense Tracker — Product Requirements (v1)

## Problem

I want to know where my money goes each month, with as little friction as possible.
Existing apps demand bank logins, subscriptions, and permission to see my financial
life. I want a private tracker I control.

## Who it is for

Me, on my iPhone. Single user. No sharing, no accounts.

## The one thing that must be true

**Logging an expense takes under 5 seconds.** If adding a coffee is slower than
not bothering, I will stop using the app and the data becomes worthless. Every
design decision loses to this one.

## v1 scope — in

| # | Capability | Done means |
|---|---|---|
| 1 | Add an expense | Amount, category, date (defaults to today), optional note. Saved and visible in the list. |
| 2 | See my expenses | Reverse-chronological list grouped by day, each day showing its total. |
| 3 | Fix mistakes | Edit any field of an expense; delete an expense with undo. |
| 4 | Categories | Seeded sensible defaults. I can add, rename, recolour, and hide a category. |
| 5 | Know my month | Current-month total, plus per-category totals sorted biggest first. Switch between months. |

## v1 scope — explicitly out

Deferred deliberately. Each is a real feature; none is needed to answer
"where did my money go this month".

- Budgets and limits
- Recurring expenses
- Receipt photos / OCR
- Income, accounts, transfers, net worth
- Multiple currencies
- Charts beyond a simple per-category bar
- CSV / data export
- Cloud sync and multi-device
- Widgets, Siri, notifications
- Search and filtering

## Non-functional requirements

- **Offline always.** v1 makes zero network calls. The app must work in airplane mode.
- **Private by default.** No analytics, no crash reporting to third parties, no
  telemetry. Financial data never leaves the device in v1.
- **Durable.** Data survives app restarts, app updates, and iOS version upgrades.
- **Fast.** List scrolls smoothly at 2,000 expenses. Cold start under 2 seconds.
- **Legible.** Readable one-handed, works in light and dark mode, respects iOS
  Dynamic Type.

## Decisions already made

| Decision | Choice | Why |
|---|---|---|
| Platform | iOS only, via Expo | Development host is Windows; Expo is the only route from Windows to a real iPhone. |
| Storage | On-device SQLite | Private, offline, free, fast. |
| Sync | Not in v1, but not foreclosed | Data access sits behind a repository interface so a syncing implementation can be added without touching UI. |
| Distribution | Personal device only | No Apple Developer account, no App Store review, no cost. |

## Open questions

Record new ones here as they come up rather than deciding them silently
mid-build.

- **Which currency?** v1 records one currency (multiple are out of scope), but
  which one was never stated. Amounts show `CURRENCY_SYMBOL` from
  `src/lib/money.ts`, set to `$` as a placeholder since M7. Answering this is a
  one-line change.
