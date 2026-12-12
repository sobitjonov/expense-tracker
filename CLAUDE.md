# Expense Tracker

Private, offline-first personal expense tracker. iOS only, via Expo.
Single user (the owner's iPhone). No backend in v1.

Read `docs/PRD.md` for scope, `docs/ARCHITECTURE.md` for layering and the
decision log, `docs/ROADMAP.md` for the current milestone.

## Critical environment constraint

The development host is **Windows**. There is no macOS and no Xcode.

- Never suggest running `pod install`, opening `.xcworkspace`, or `npx expo run:ios`.
- Never suggest the iOS Simulator. It does not exist on this machine.
- Testing happens on a physical iPhone via Expo Go over the local network.
- Stay in the Expo managed workflow. Do not add a dependency that requires
  native linking without flagging the constraint first.

## Commands

```bash
npm start           # Expo dev server + QR code for the iPhone
npm run typecheck   # tsc --noEmit
npm run lint        # eslint . (NOT `expo lint` — its SDK 58 version check is broken)
npm test            # Jest
npm run doctor      # expo-doctor: dependency and config health
```

## Before you tell me something is done

Run `npm run typecheck` and `npm test`. Both must pass.

If you did not run them, say so explicitly rather than implying the work is
verified. "I wrote this but have not run it" is a useful sentence. "Done" when
you did not check is not.

If a test fails, show me the output. Do not describe the failure in your own
words instead of pasting it.

## Code rules

- TypeScript `strict`. **No `any`**, no `@ts-ignore`, no `as unknown as`.
  If types are fighting you, the design is probably wrong — say so.
- **All SQL lives in `src/data/`.** Screens and components talk to repository
  interfaces, never to the database. This is the one architectural rule.
- **Money is integer minor units (cents).** Never store or arithmetic money as
  a float. Convert only when formatting for display.
- **Dates spent are ISO date strings** (`'2026-11-05'`), no time, no timezone.
- Functional components, hooks, named exports.
- Co-locate tests as `*.test.ts` beside the file under test.
- **`FlatList`/`SectionList` rows can be missing from a test render.** They
  virtualise, `initialNumToRender` defaults to 10, section headers count as
  cells, and a test viewport has no height to scroll. A row past that window
  never mounts, so the assertion fails while the app is fine. Keep list tests
  to a few items rather than raising `initialNumToRender` in app code.
- **`@testing-library/react-native` v14 is async throughout.** `await render(...)`,
  `await fireEvent.press(...)`, `await fireEvent.changeText(...)` — all of them
  return Promises. Synchronous examples from older docs or from memory are
  wrong, and the failures are confusing: elements go missing in later tests
  rather than the offending call erroring. Read the installed `.d.ts` when
  unsure.
## Working style

- **Ask before adding a dependency.** Explain what it solves and what it costs.
- **Ask before changing `app.json`, `tsconfig.json`, or the Expo SDK version.**
  These break the build in ways that are hard to diagnose remotely.
- **Ask before every commit.** Show me the message and wait for a yes. A
  finished milestone, a green test run, or work that simply looks done is not
  approval to commit. **Never push to any remote** unless I ask for it in so
  many words.
- **Never start a new milestone without asking first.** Confirming that the
  previous milestone works is an answer to a verification question, not
  approval to begin new scope. Finish the milestone, verify it, ask to commit,
  then stop and ask separately whether to begin the next one. Wait for a yes.
- **Stay in the current milestone.** If you spot something worth doing that is
  out of scope, add it to the parking lot in `docs/ROADMAP.md` and mention it.
  Do not quietly build it.
- **Record decisions.** Anything architectural goes in the decision log in
  `docs/ARCHITECTURE.md`. A decision that lives only in a chat transcript will
  be silently reversed by a future session.
- Prefer editing an existing file over creating a new one.
- No comments explaining *what* code does. Comments explain *why*, and only
  where the reason is not obvious.

## Teaching mode

The owner is using this project to learn AI-assisted development. They are an
experienced developer who is new to mobile.

- Explain the *why* behind mobile-specific and workflow choices. Skip
  explanations of general programming.
- When there is a real trade-off, name it and give a recommendation. Do not
  present a neutral menu of options.
- Flag anti-patterns when you see them, including in instructions you are given.
