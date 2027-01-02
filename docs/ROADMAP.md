# Roadmap

## The rule for every milestone

**Each milestone ends with something you can see working on your iPhone, or a
test you can watch pass.** No milestone is "build the data layer" with nothing
to observe at the end.

This matters specifically because you are working with an AI. If you let me
build three milestones before you check anything, and milestone 1 had a wrong
assumption in it, you now have three milestones of code built on that
assumption and no idea where the rot starts. Short verifiable slices mean a
mistake costs you one slice.

Work one milestone at a time. Finish, verify, then stop: ask before
committing, and ask again before starting the next one.

---

## M0 — Toolchain and an app on the phone

**Goal:** a blank Expo app running on your actual iPhone.

- [x] Install Node.js LTS on Windows (v26.13.0, npm 11.20.0)
- [x] Create the Expo app with TypeScript and Expo Router (SDK 58)
- [x] Strip template demo content and prune unused dependencies
- [x] Wire up `typecheck`, `lint`, `test`, `doctor` scripts and verify all four pass
- [x] Install Expo Go on the iPhone
- [x] Sign in to the same Expo account in both Expo Go and the Expo CLI
- [x] Run the dev server, scan the QR code, see the app on the phone
- [x] Change a line of text, watch it hot-reload on the phone
- [x] `git init`, first commit

**Verify:** your own words render on your iPhone, and editing them updates live.

**Why first:** this is the step most likely to fail for environment reasons
(firewall, Wi-Fi, versions). Prove the loop works before any real code exists,
while there is nothing else to blame.

---

## M1 — Data layer, no UI

**Goal:** a tested database that the app does not use yet.

- [x] SQL schema for `categories` and `expenses`, with CHECK constraints
- [x] Migration runner on `PRAGMA user_version`, applied on app start
- [x] `ExpenseRepository` and `CategoryRepository` interfaces
- [x] SQLite implementations of both
- [x] Default categories seeded on first launch
- [x] Money helpers: `toMinor`, `fromMinor`, `formatMoney`, fully unit-tested
- [x] Repository tests: create, read, update, delete, month-range query
- [x] Confirm on device that the app launches, migrates and seeds (8 categories
      listed on screen in their own colours)

**Verify:** `npm test` passes, and the money tests prove `0.1 + 0.2` cannot
break your totals.

**Why before UI:** this is the layer where mistakes are expensive to fix later
and cheap to test now. A wrong column type found at M1 is a one-line edit; found
at M5 it is a migration plus a data fix plus every screen that read it.

---

## M2 — The vertical slice: add and see an expense

**Goal:** the core loop of the entire app, end to end.

- [x] Expense list screen, grouped by day with per-day totals
- [x] Add-expense screen: decimal keypad, category chips, date stepper, note
- [x] Saving navigates back and the new expense appears
- [x] Empty state for a fresh install
- [x] Add a real expense on device, force-quit, reopen, confirm it survived
- [x] Time the add flow with a stopwatch: measured under 5 seconds, so the
      PRD's primary constraint holds at M2

**Verify:** add a real expense on your phone. Force-quit the app. Reopen it.
The expense is still there.

**Why this shape:** it touches every layer — UI, repository, database, and back.
If the architecture has a flaw, this slice reveals it while there are only two
screens to change.

Also: **time the add flow with a stopwatch here.** The PRD says under 5 seconds.
Find out now whether that is true, while the flow is still cheap to redesign.

---

## M3 — Fix mistakes

- [x] Tap an expense to edit it
- [x] Delete with undo (toast, not a confirmation dialog)
- [x] Validation: no empty amount, no zero, no future date beyond today, with
      the reason shown rather than a dead Save button
- [x] Edit and delete on the phone; confirm undo restores the expense

**Verify:** edit and delete on the phone; undo restores the expense.

---

## M4 — Categories

- [x] Category management screen: list, add, rename, recolour, archive
- [x] Archived categories hidden from the picker but preserved on old expenses
- [x] Deleting is forbidden where expenses reference the category — archive instead
- [x] Archiving the last active category is refused, since the add form would
      otherwise have no choices and nothing could be recorded
- [x] Archive a used category on the phone; confirm old expenses still show it

**Verify:** archive a used category; old expenses still display it correctly.

---

## M5 — Know my month

- [x] Month summary: total and per-category breakdown, biggest first
- [x] Simple horizontal bar per category
- [x] Month switcher (previous / next, no navigating past empty future months)
- [x] Tests prove the per-category totals reconcile to the month total exactly,
      across awkward cent values and across a thousand rows
- [ ] Check the reconciliation once by hand on the phone, with a calculator

**Verify:** the per-category totals add up to exactly the month total. Check it
by hand once with a calculator — this is where integer cents earns its keep.

---

## M6 — Make it feel like a real app

- [x] Dark mode: every colour is a theme token with tested contrast; checked
      on the phone in both appearances
- [x] App icon and splash screen: artwork installed and the config validates.
      Expo Go always shows its own icon and launch screen, so neither has been
      seen on the phone; that needs a standalone build
- [x] Haptic feedback on save: confirmed on the phone
- [x] Loading and error states everywhere: every load has a retry or a way
      back, a failed load no longer reads as "no longer exists", and a failed
      undo clears itself
- [x] Dynamic Type honoured: display text capped at 1.5x, rows wrap; checked
      on the phone
- [x] One pass with VoiceOver on: named swatches, grouped rows, adjustable
      steppers, announced undo; checked on the phone
- [ ] A week as the only expense tracker, with a list of what annoys you

**Verify:** use it as your only expense tracker for a full week without
touching the code. Keep a list of what annoys you — that list is v2's PRD.

The week of use waits until M7: the visual design was judged immature at the
end of M6, so a week now would only confirm what is already known.

---

## M7 — Design language

**Goal:** the app looks and feels like an app Apple ships, not a set of screens
each styled on its own.

**Why this exists:** design was never specified, so every screen invented its
own header, buttons, spacing (11 distinct values) and radii. Tests and device
checks verified behaviour only, so nothing caught it. The lesson for the next
project: choose the design language and mock the screens *before* M2.

**Approach:** native iOS conventions rather than a custom brand. The system
navigation bar, inset grouped lists, SF Symbols and the iOS text styles are a
complete, tested design system that costs nothing to adopt.

- [x] Mockups of the list, the add screen, the summary and dark mode, on a
      design canvas; the go-ahead to build them given 12 December
- [x] Currency decided: Uzbek sum, whole sums, `45 000 soʻm` (decision log,
      12 December). The amount field (a right-aligned number with `soʻm`
      after it, not in the mockup) checked on the phone 12 December
- [x] Design tokens: spacing scale, radii, iOS text styles, semantic colours
- [x] Building blocks: SectionHeader, GroupedSection, GroupedCell, ListRow,
      Button (primary, secondary, destructive), TextButton, IconButton,
      SheetHeader, CategoryTile, SegmentBar, Icon (SF Symbols); amounts use
      tabular figures
- [x] Native navigation bar with a collapsing large title on the main list;
      the sheets draw a matching bar (the decision log says why)
- [x] Screens moved over: list, add/edit, summary, categories, category form
- [x] Category icons: defaults get one through migration 2, others show a tag
- [x] Lint fails on a hex colour in UI code, so the system cannot be bypassed
- [x] Each screen compared with its mockup on the phone. The first check
      found cards, rows and buttons unstyled (`Link asChild` stripping
      styles); after the fix they match
- [x] Re-time the add flow: still under 5 seconds with sum amounts,
      confirmed on the phone 12 December

**Verify:** each screen on the phone next to its mockup; the add flow re-timed
with a stopwatch, because a redesign is exactly how a fast flow gets slower.

---

## M8 — Standalone app on the iPhone (free Apple ID)

**Goal:** the app runs from the home screen without Expo Go or a computer,
and the data survives the weekly re-install.

**Why this way:** no paid Apple Developer account ($99 a year), so no
TestFlight. A free Apple ID can sign an app for your own device, but the
signature expires after 7 days and the app must be re-installed. Installing
over the existing app is an update, so the database is kept. Changing the
bundle ID or deleting the app is not, and the data is gone.

**Where it is built (changed 30 December):** Expo SDK 58 needs Xcode 26.4+,
which needs macOS Tahoe. The owner's Mac (13-inch, 2020, two Thunderbolt
ports) stops at Sequoia. So GitHub Actions builds the app unsigned on its own
Mac, and the owner's Mac only signs and installs it. No Apple credentials go
to GitHub. The weekly re-sign reuses the last build; a new build is needed
only when the code changes.

- [x] Mac setup: Node 24, clone the repo, `npm ci`; Xcode 16.2 already has a
      Personal Team and a valid signing certificate
- [x] `app.json`: `ios.bundleIdentifier` is `com.sobitjonov.expensetracker`,
      chosen once and never changed
- [x] `.github/workflows/build-ios.yml`: started by hand, generates `ios/`
      with `expo prebuild` and uploads an unsigned Release `.ipa`; first
      build passed 31 December
- [x] iPhone, once: Developer Mode on (Settings → Privacy & Security),
      cable to the Mac for the first install, then trust the profile
      (Settings → General → VPN & Device Management)
- [x] `scripts/install-ios.sh` on the Mac: gets a 7-day profile for the
      bundle ID, signs the downloaded build and installs it over the
      existing app
- [x] The data test: re-installed 2 January, the expense was still there and
      the 7 days restarted
- [x] Weekly re-sign runbook in the README: the exact steps, and the two
      rules (same bundle ID, never delete the app)
- [x] Offline check: opens in airplane mode with the cable unplugged
- [x] Visual check: icon, splash screen and the main screens on the phone

**Verify:**
- `npm run typecheck` and `npm test` pass.
- The app opens with the Mac switched off and the phone in airplane mode.
- The data test: add an expense, sign and install again, and the expense is
  still there. This proves the weekly cycle on day one, not day eight.
- The list, add screen and summary on the phone compared with the M7
  screenshots from Expo Go; the icon and splash screen checked for the first
  time, since Expo Go never showed them.

**Known:** data entered in Expo Go stays in Expo Go; the standalone app
starts empty.

---

## Parking lot

Ideas that arrive mid-build go here instead of into the current milestone.
Writing them down is what lets you say no without losing them.

- Budgets per category
- Recurring expenses
- CSV export
- Cloud sync (the repository interface exists for this)
- Home screen widget
- Receipt photos
- Remember the last category used and preselect it, to cut the add flow to
  amount + Save. Deliberately not in v1: it needs somewhere to persist a
  preference, and miscategorised expenses are worse than one extra tap.
- A calendar picker for choosing a date far in the past.
- Month switcher on the list (currently shows the current month only; M5).
- Swipe-to-delete on the list row, so deleting does not require opening
  the edit screen first.
- Patch-level dependency updates within SDK 58 (`npx expo install --check`).
- Choosing a category's icon in the category form. Since M7 the defaults
  have icons and everything else shows a tag; nothing lets you pick one.
- Reordering categories by drag. `sort_order` exists and is respected, but
  only the creation order ever writes it.
- A month switcher on the expense list itself. The list shows the current
  month only; browsing history happens on the summary screen.
- Dark and tinted app icon variants (iOS 18 home screen modes). Only
  visible in a standalone build, which arrives in M8.
- Backup and restore (raised 14 December). From M8 the only copy of the
  data is inside one sideloaded app: deleting it, or a bundle ID change,
  loses everything. CSV export above is one way; a restore path is what
  makes it a backup. The risk is accepted for M8.
- `npm run doctor` fails: `expo-doctor` is not a devDependency, so only
  `npx expo-doctor` works. Adding it is a dependency change. Its version
  check also now reports three minor-version mismatches within SDK 58
  (`expo`, `expo-router`, `react-native-screens`), not just patches.
- Group digits in the amount field while typing (`1 250 000`, not
  `1250000`). Sum amounts run to 6–7 digits, which are hard to check at a
  glance; deferred because reformatting a field mid-typing moves the cursor.
- A `000` key or quick amounts above the keypad, for the same reason.
- The unused Android icon files in `assets/images`, left from the template.
  The app is iOS only.
- See the expenses inside a category on the summary (raised 12 December).
  The summary answers "how much went to Food" but not "on what". This
  changes PRD capability 5, so it needs a PRD row, a mockup of the open
  and closed states, and a decision between expanding in place and opening
  a separate screen before any code.
- Android version (raised 30 December), considered after M8 as its own
  milestone. The data layer should carry over. It needs `android` in
  `app.json` with a permanent package name, Android equivalents for the SF
  Symbols in `icon.tsx`, and a check of sheets, keyboard and back button on a
  real phone. It changes the PRD's iOS-only row.
