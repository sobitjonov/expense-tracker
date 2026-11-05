# Expense Tracker

Private, offline-first personal expense tracker for iOS, built with Expo.

| Document | Contents |
| --- | --- |
| [docs/PRD.md](docs/PRD.md) | Scope, non-goals, non-functional requirements |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Stack, layering, data model, decision log |
| [docs/ROADMAP.md](docs/ROADMAP.md) | Milestones M0-M6 |
| [CLAUDE.md](CLAUDE.md) | Standing instructions for AI assistance |
| [AGENTS.md](AGENTS.md) | Expo-specific agent guidance (from the Expo template) |

## Development

The development host is Windows. **There is no macOS, so iOS cannot be built
locally.** Development runs on a physical iPhone through Expo Go.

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
- The Expo Go app on an iPhone, on the same Wi-Fi network as this machine
