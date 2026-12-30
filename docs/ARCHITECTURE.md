# Architecture

## Stack

| Layer | Choice | Why this one |
|---|---|---|
| Runtime | Expo (managed workflow) | Only practical path from a Windows host to a real iPhone. Handles native modules without Xcode. |
| Language | TypeScript, `strict: true` | Types are the cheapest verification loop available. See "Why strict typing matters more with AI" below. |
| Routing | Expo Router | File-based routing, now the Expo default. Screens are files; structure is visible in the file tree. |
| Database | `expo-sqlite` | Real SQL on device. Survives restarts and upgrades. Handles thousands of rows trivially. |
| Query layer | Hand-written SQL behind a `SqlExecutor` interface | Two tables and about ten queries did not justify Drizzle plus `drizzle-kit`, `babel-plugin-inline-import`, and three config files. See the decision log. |
| Test driver | `node:sqlite` (built into Node) | `expo-sqlite` is a native module and cannot load under Jest. Node ships SQLite, so repository tests run real SQL with zero extra dependencies. |
| UI state | Zustand | Small, no boilerplate, no providers. Enough for v1's needs. |
| Styling | `StyleSheet` + a theme module | Deliberately boring — see "Fewer layers" below. |
| Tests | Jest + React Native Testing Library | Logic and component tests. The automated half of the verification loop. |

## Layering rule — the one rule that matters

```
  src/app/       Screens and navigation. Expo Router owns this folder.
    |
  src/features/  Feature UI + hooks. Knows about the domain, not about SQL.
    |
  src/data/      Repository interfaces + SQLite implementations, the schema
    |          and its migrations. Owns ALL SQL. Contains no React.
    |
  src/lib/       Pure helpers with no dependencies: money, dates.
```

**Dependencies point downward only.** A screen may never import from `src/db`
or write SQL. It talks to a repository interface.

This is not architecture astronomy — it buys three concrete things:

1. The cloud-sync version of v2 is a new class implementing the same interface.
   Zero UI changes.
2. Business logic becomes testable without rendering anything or booting a
   simulator.
3. When something is wrong, the layer tells you where to look.

## Data model (v1)

```
categories                      expenses
----------                      --------
id           text pk            id           text pk
name         text               amount_minor integer   <- see below
color        text                 category_id  text fk -> categories.id
icon         text                spent_on     text      (ISO date, 'YYYY-MM-DD')
is_archived  integer            note         text null
sort_order   integer            created_at   integer   (epoch ms)
                                updated_at   integer   (epoch ms)
```

### Money is stored as integer minor units

`amount_minor` holds **cents**, not dollars. `12.34` is stored as `1234`.

Floating-point arithmetic cannot represent most decimal fractions exactly, so
`0.1 + 0.2 === 0.30000000000000004`. Summing a few hundred float expenses
produces totals that are visibly wrong by a cent or two — the kind of bug that
destroys trust in a finance app and is miserable to retrofit. Integers are
exact. Convert at the display boundary only.

### Dates are stored as ISO date strings

`spent_on` is `'2026-11-05'`, with no time and no timezone. An expense happened
on a *calendar day* from the user's point of view. Storing a UTC timestamp means
an expense logged at 11pm can appear on the previous day after travel — a
genuinely confusing bug. Timestamps (`created_at`) stay as epoch milliseconds
because those are real instants.

## Fewer layers, on purpose

v1 skips NativeWind, TanStack Query, and a component library, even though all
three are good tools.

Every toolchain layer is somewhere my generated code can be *subtly* wrong in a
way that still compiles and still renders. A misunderstood Tailwind-for-native
class or a stale query cache produces a bug you have to debug through an
abstraction you did not write. Early on, the ability to read the whole stack
yourself is worth more than the velocity those tools add.

Add them later, deliberately, one at a time, when you feel the specific pain
each one solves.

## Why strict typing matters more with AI assistance

I can produce plausible code that references a field that does not exist,
returns the wrong shape, or forgets a null case. You will not catch all of that
by reading it — plausible code reads as correct.

`tsc` catches it in two seconds, every time, without needing to be clever. This
is why `strict: true` and `any` being banned are not style preferences here:
they are the mechanism by which my mistakes become visible to you.

## Decision log

Append to this as decisions get made. Future sessions read this file; a decision
that exists only in a chat transcript is a decision that will be silently
reversed.

| Date | Decision | Alternatives considered | Reasoning |
|---|---|---|---|
| 2026-11-05 | Expo over bare React Native | Bare RN, Flutter, native Swift | Windows host rules out local iOS builds; Expo Go runs on a real iPhone over Wi-Fi. |
| 2026-11-05 | Money as integer cents | Float dollars, decimal library | Exactness, zero dependencies. |
| 2026-11-05 | Repository interface in v1 | Direct SQL from components | Makes v2 sync additive rather than a rewrite. |
| 2026-11-05 | No styling framework in v1 | NativeWind, Tamagui | Reduce layers where AI-generated errors can hide. |
| 2026-11-05 | Expo SDK 58, routes in `src/app/` | `app/` at repo root | The SDK 58 template places routes under `src/app/`; followed the template rather than fighting it. |
| 2026-11-05 | Dropped web support entirely | Keep `react-native-web`, stub CSS in Jest | `expo-sqlite` is not viable in a browser and the PRD is iOS-only. Removed `react-dom`, `react-native-web`, `global.css`. |
| 2026-11-05 | Pruned 7 unused template deps | Leave them installed | `@expo/ui`, `expo-device`, `expo-glass-effect`, `expo-image`, `expo-symbols`, `expo-web-browser`, `expo-font` were only used by demo screens. `expo-doctor` confirms 20/20 after removal. |
| 2026-11-05 | Kept template `ThemedText`/`ThemedView`/`theme.ts` | Write our own | Small, self-contained, and gives dark mode for free in M6. |
| 2026-11-05 | `lint` script calls `eslint .`, not `expo lint` | `expo lint` | The SDK 58 CLI has a broken ESLint version check that rejects ESLint 9. Its own error message recommends calling `eslint` directly. |
| 2026-11-06 | Hand-written SQL instead of Drizzle ORM | Drizzle + drizzle-kit | **Reverses the 2026-11-05 Drizzle entry.** Written before the Expo integration cost was known: Drizzle needs `babel-plugin-inline-import`, `metro.config.js`, `babel.config.js` and `drizzle.config.ts`. For 2 tables the type safety is not worth four more failure points on a platform that has already produced three toolchain bugs. SQL stays confined to `src/data/`. |
| 2026-11-06 | `node:sqlite` as the test driver | `better-sqlite3`, mocking the repositories | `expo-sqlite` cannot load under Jest. `better-sqlite3` needs node-gyp and has no Node 26 prebuilds on Windows. Node 26 ships SQLite 3.54, so tests run real SQL with no new dependency. Mocks would not have caught the foreign-key or CHECK behaviour. |
| 2026-11-06 | CHECK constraints instead of STRICT tables | `STRICT` tables | STRICT needs SQLite 3.37+, and an unlaunchable app is a bad way to discover the bundled version. CHECK constraints are universally supported and assert more: `amount_minor > 0` and an integer, `spent_on` matching a date pattern. |
| 2026-11-06 | Schema version in `PRAGMA user_version` | A metadata table | Costs nothing, cannot drift from the file it describes, and needs no bootstrapping migration of its own. |
| 2026-11-06 | Timestamp+random ids, not UUIDs | `expo-crypto` randomUUID | No dependency, and nothing in v1 needs global uniqueness. The generator is injected into the repositories, so switching to UUIDv7 for cloud sync touches one file and keeps tests deterministic. |
| 2026-11-10 | Date chosen with a day stepper, not a calendar picker | `@react-native-community/datetimepicker`, `@expo/ui` | Zero new dependencies, and faster against the PRD's 5-second constraint: the default is today, and one tap reaches yesterday. A calendar modal is more taps for the common case. Revisit if editing old expenses becomes common in M3. |
| 2026-11-10 | `DatabaseProvider` accepts an injected `value` | Export the context; refactor screens to take props | `expo-sqlite` cannot load under Jest, so without injection the screens are untestable. Tests pass a `node:sqlite`-backed database and exercise the real repositories, which is how the add flow is covered end to end. |
| 2026-11-10 | Screens are thin route files; UI lives in `src/features/` | Put components in `src/app/` | Expo Router treats every file in `src/app/` as a route, so a component placed there becomes a navigable screen. `AGENTS.md` states this too. |
| 2026-11-23 | Undo by re-inserting the row, via `ExpenseRepository.restore` | A `deleted_at` soft-delete column | No migration, and a deleted row genuinely leaves the table, so every existing query stays correct without learning to filter. `restore` keeps the original id and timestamps, which `create` cannot. |
| 2026-11-23 | Delete offers undo instead of asking for confirmation | A confirmation dialog | A dialog taxes every delete to prevent a rare mistake. Undo costs nothing on the happy path and still fixes the mistake. Letting the offer lapse is the confirmation. |
| 2026-11-23 | One `ExpenseForm` for create and edit | A separate edit screen | The two differ by a prefill, a title, and a delete button. Two forms would drift apart, and the add flow is the one measured against the 5-second constraint. |
| 2026-11-23 | List reload after undo uses a counter plus a ref | Bump a `useCallback` dependency | An undo lands while the list is focused, so `useFocusEffect` never fires again. Abusing the callback identity worked but lint flagged it correctly; a ref reacts to a restore actually happening rather than to `load` changing identity. |
| 2026-12-11 | Fixed colour palette, not a colour picker | A hue/saturation picker, a hex field | Every palette value is legible on both the light and dark background, which an arbitrary hex is not, and it needs no dependency. Recolouring is a 14-way tap. |
| 2026-12-11 | `expenseCount` exposed, and `remove` refuses a category in use | Rely on the foreign key raising ON DELETE RESTRICT | The count lets the screen offer Delete or Archive rather than offering Delete and then failing. The FK stays as the backstop; `CategoryInUseError` is what the UI reads. |
| 2026-12-11 | Archiving the last active category is refused | Allow it; let the add form show an empty picker | **Not in the roadmap.** Archiving everything leaves the add-expense form with no categories and no way to record anything, so the app would be bricked by a legal action. `LastActiveCategoryError` pins one active. |
| 2026-12-12 | Month totals summed in memory, not with a SQL GROUP BY | `GROUP BY category_id` in the repository | The breakdown and the list must agree; one source of truth is how that is guaranteed rather than hoped for. `summariseMonth` is a pure function over the same expenses the list renders, so it needs no database to test, and a month holds too few rows for the query to pay for itself. |
| 2026-12-12 | The summary is its own screen, owning its own month | Put the switcher and breakdown on the expense list | Keeps the list uncluttered and the add flow untouched, since that is the one measured against the 5-second constraint. The cost: the list still shows the current month only, which is in the parking lot. |
| 2026-12-12 | Percentages are rounded for display and need not total 100 | Force the percentages to sum to 100 | The amounts are what reconcile, and they do so exactly because they are integer sums. Fudging a percentage to make a column add up would misreport a real number to fix a cosmetic one. |
| 2026-12-12 | Every UI colour is a theme token with a light and a dark value, and the text pairs are tested for 4.5:1 contrast | Hex values written in each screen | A hex in a screen cannot follow the system appearance; ten had accumulated by M5. `contrast.test.ts` fails the build if a token change breaks legibility, rather than leaving it to be noticed on the phone. |
| 2026-12-12 | Accent darkened from `#208AEF` to `#0A6CD6` | Keep the template blue | White on the template blue measures 3.53:1, under the 4.5:1 floor for the 14pt labels it carries. The new value is 5.09:1. |
| 2026-12-12 | Text on a category colour is black or white, whichever contrasts more | Always white | White fails on 12 of the 14 palette colours, down to 1.53:1 on amber. The palette test asserts every swatch can carry a legible label. |
| 2026-12-12 | Dynamic Type: body text unlimited, display text (32pt and up) capped at 1.5x | Cap nothing; cap everything | Uncapped, a 48pt title reaches roughly 150pt at the largest accessibility size and pushes the content off the screen. Capping body text would defeat the setting. iOS caps its own large titles the same way. |
| 2026-12-12 | Steppers are one VoiceOver *adjustable* element (swipe up/down) | Leave the - and + buttons as separate elements | Otherwise VoiceOver reads three stops and never says the new value after a change. Adjustable is how iOS presents its own pickers. |
| 2026-12-12 | Undo window is 20 s while VoiceOver runs, 6 s otherwise, and the offer is announced | 6 s always; no time limit | Six seconds is enough to see and tap a toast, but not to hear an announcement and then swipe to the button. No limit would leave the toast covering the list. |
| 2026-12-12 | Haptics behind `lib/haptics.confirmSaved`, fired after a save lands, never awaited, failures swallowed | Call `expo-haptics` from screens | One seam to mock in tests. A haptic failure after a successful save must not show as an error. Saves only: archive and delete do not tap, so the tap keeps one meaning. |
| 2026-12-12 | The splash is held until the database opens, and hidden on failure too | Let it auto-hide | Without this, cold start goes splash, then spinner, then list. Hiding on failure matters: a splash that never lifts hides the error and looks like a hung app. |
| 2026-12-12 | Splash background matches the app background in each appearance, not the brand blue | The template's full-screen blue | Apple's guidance is that a launch screen should resemble the first screen. A blue flash before a white or black list reads as two apps loading. |
| 2026-12-12 | Native iOS design language: grouped lists, iOS text styles, SF Symbols, built as tokens (`constants/theme.ts`) and building blocks (`src/components`) | A custom visual identity | M6 shipped working but looked unfinished, because nothing was ever designed. Apple's conventions are a complete design system the user already reads fluently, at no design cost. A custom brand is harder to get right than to adopt. |
| 2026-12-12 | Hex colours are banned in UI code by lint (`no-restricted-syntax` in `eslint.config.js`) | Rely on review | Ten one-off colours built up in screens by M6 without anyone choosing them. A rule that fails `npm run lint` stops that in any future session; review does not. Category colours are data and live in `.ts` files, outside the rule. |
| 2026-12-12 | The native navigation bar on the main list only; modal sheets draw `SheetHeader` | Native headers everywhere | The list gets the collapsing large title, which only the native bar can do. The forms rely on KeyboardAvoidingView keeping Save above the keypad, verified on the phone with the form at the top of the sheet. A native header shifts the offset it measures from, and that cannot be checked from Windows. |
| 2026-12-12 | Save stays a full-width button above the keypad, not "Save" in the navigation bar | The iOS convention of a top-right Save | The PRD's 5-second rule outranks convention: the bottom button is under the thumb and visible while the keypad is up. |
| 2026-12-12 | `categories.icon` stores an app key (`'cart'`), mapped to SF Symbols in `category-icons.ts` | Store SF Symbol names | The data layer stays free of Apple vocabulary, so the sync the PRD keeps open could map the same key to another platform's glyph. Migration 2 fills the defaults by their seeded name: a renamed default, or a new category, shows the generic tag. Choosing an icon in the form is parked. |
| 2026-12-12 | One `CURRENCY_SYMBOL` constant; `formatCurrency` for display, `formatMoney` stays the numeric core | Locale-derived currency via `expo-localization`; a symbol in every label | The PRD rules out multiple currencies, and which one is an open question. One constant makes the answer a one-line change, without a dependency to read the device locale. |
| 2026-12-12 | Dark mode has a separate tint (`#4DA3FF`) for tappable text; light-mode red darkened to `#C62828` | One accent for fills and text; the M6 red | `#0A6CD6` as text on black is 4.13:1; and `#D32F2F` measured 4.46:1 on the new grouped background. Both found by `contrast.test.ts`, not by eye. |
| 2026-12-12 | Navigate with `router.push` in `onPress`; `<Link asChild>` is banned by lint, and building blocks apply their own `style` after spread props | `<Link asChild>` around pressables | Found on the phone, not in tests: Link passes its own `style` to the child, and expo-router's Slot merges styles by object spread, which drops a Pressable's function style. Cards, rows and the Add button rendered unstyled. Tests mock Link, so they could not see it; a lint rule can. |
| 2026-12-12 | Currency is the Uzbek sum. Storage stays ×100 (tiyin); entry and display are whole sums, `45 000 soʻm` | Store whole sums (×1) | Tiyin are out of circulation, but changing the multiplier would mean migrating stored data and loosening the one money rule for nothing. Entry uses `number-pad` (no decimal key); the parser still reads decimals so any stored fraction stays editable, and display shows a fraction only when one is stored rather than rounding it away. Separators are a no-break space and a decimal comma, by Uzbek convention; the symbol follows the amount, so the amount field is right-aligned against it. Supersedes the `$` placeholder row above. |
| 2026-12-14 | Standalone app built on the owner's Mac with `expo run:ios --configuration Release`, signed by a free Apple ID, re-installed every 7 days | Apple Developer Program ($99 a year) with EAS Build and TestFlight; staying on Expo Go | The owner chose not to pay. Free signing expires after 7 days, but re-installing with the same bundle ID is an update, so the SQLite data stays. `ios/` comes from `expo prebuild` and stays gitignored, so the project remains managed-workflow and daily work stays on Windows with Expo Go. The cost: a weekly trip to the Mac, and the data lives in one place (backup is parked). |
| 2026-12-30 | GitHub Actions builds the app unsigned; the owner's Mac signs and installs it | Building on that Mac; borrowing a newer Mac every week; the Apple Developer Program | Expo SDK 58 needs Xcode 26.4+, which needs macOS Tahoe, and the owner's 2020 Intel MacBook Pro stops at Sequoia. Signing does not need the new Xcode, so the free Apple ID and its certificate stay on the Mac and GitHub holds no credentials. The repository is public, so standard runners are free, and signed-in GitHub users can download the unsigned build, which contains no user data. Supersedes the build location in the row above; free signing and the 7-day cycle are unchanged. |
