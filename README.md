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
physical iPhone through Expo Go. The standalone app is built on a Mac (M8 in
the roadmap).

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
