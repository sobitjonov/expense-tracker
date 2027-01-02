# Expense Tracker

Private, offline-first personal expense tracker for iOS, built with Expo.

| Document | Contents |
| --- | --- |
| [docs/PRD.md](docs/PRD.md) | Scope, non-goals, non-functional requirements |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Stack, layering, data model, decision log |
| [docs/ROADMAP.md](docs/ROADMAP.md) | Milestones M0-M8 |
| [CLAUDE.md](CLAUDE.md) | Standing instructions for AI assistance |
| [AGENTS.md](AGENTS.md) | Expo-specific agent guidance (from the Expo template) |

## Development

The development host is Windows, which cannot build iOS. Development runs on a
physical iPhone through Expo Go. The standalone app is built by GitHub
Actions and installed from a Mac (see below).

```bash
npm start           # dev server + QR code to scan with the iPhone
npm run typecheck   # tsc --noEmit
npm run lint        # expo lint
npm test            # jest
```

Add dependencies with `npx expo install <pkg>`, never `npm install <pkg>` —
Expo resolves the version matching the installed SDK.

## Requirements

- Node.js LTS
- A free Expo account. Expo Go requires both the phone app and the CLI to be
  signed in to the same account: `npx expo login` on this machine, and the
  same account inside Expo Go on the iPhone.
- The Expo Go app on an iPhone, on the same Wi-Fi network as this machine

## Installing on the iPhone

The app is signed with a free Apple ID, so it stops opening 7 days after each
install. Installing it again restarts the 7 days and keeps the data.

**Two rules, because the only copy of the data is inside the app:**

1. Never delete the app from the iPhone, even if it stops opening. If it has
   expired, install it again.
2. Never change `ios.bundleIdentifier` in `app.json`. iOS would treat it as a
   different app, which starts empty.

### Every week, on the Mac

Connect the iPhone by cable, unlock it, then:

```bash
cd ~/Documents/coding/finance_tracker
scripts/install-ios.sh ~/Downloads/ExpenseTracker-unsigned.ipa
```

The last line it prints is the date to run it again by. Add `--dry-run` before
the file to check a build without using the Apple ID or the iPhone.

### After a code change

1. Push to `main`, then run **Build iOS app (unsigned)** from the repository's
   Actions tab. It takes about 15 minutes, plus any wait for a free runner.
2. Download `ExpenseTracker-unsigned` from the finished run and unzip it.
   GitHub deletes it after 90 days, so keep the `.ipa`.
3. Install it with the command above, using the new file.

### First time on a new iPhone or Mac

- Mac: sign in to the Apple ID under Xcode → Settings → Accounts.
- iPhone: turn on Settings → Privacy & Security → Developer Mode. After the
  first install, trust the Apple ID under Settings → General → VPN & Device
  Management.

## Windows notes

PowerShell blocks `.ps1` scripts unless an execution policy allows them, so a
bare `npx` or `npm` can fail with `running scripts is disabled on this system`.
Either allow local scripts once per user:

```powershell
Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
```

or call the `.cmd` shims, which are not PowerShell scripts and always work:

```powershell
npx.cmd expo start
npm.cmd test
```

### `expo login` cannot use the browser here

`npx expo login` defaults to browser-based SSO, which is broken on Windows: the
CLI hands the login URL to `cmd.exe /c start` unquoted, and `cmd` treats the
URL's `&` characters as command separators. The command crashes, taking its
local callback server with it, so opening the printed link by hand does not
work either. Use the username/password flow instead:

```powershell
npx expo login --no-browser
```
