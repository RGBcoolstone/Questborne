# Questborne multi-platform architecture

## Product shape

Questborne is one product delivered through three first-party clients:

1. **Web** — the existing React/Vite academy, account management, learning dashboard and social surfaces.
2. **Desktop** — a Tauri 2 + Rust application, starting with Windows. Native capabilities such as game detection, system notifications and global controls live in the desktop host, not in browser code.
3. **Mobile** — a React Native application. Android can offer opt-in foreground-game detection after the user grants Usage Access. iOS Presence is manual; do not attempt private APIs or claim unrestricted app detection.

All clients use the existing Firebase identity and authenticated Vercel API boundary. Firestore remains the source of truth for account and learning state. Native clients receive device-scoped credentials rather than long-lived browser session cookies or reusable Firebase secrets.

**Native API authentication is an explicit prerequisite:** current web API routes authenticate with an HttpOnly same-origin session cookie. A packaged Tauri origin cannot assume that cookie will be available to the Vercel API. Before shipping the desktop client, implement and test a native-safe authenticated transport (short-lived Firebase ID-token verification or, preferably for long-lived companion sessions, revocable device-scoped credentials), plus a narrowly scoped network/CORS policy. Do not work around this by putting server secrets in the desktop bundle.

## Repository layout target

- `src/`, `api/`, `server/` — current web client and API.
- `packages/contracts/` — cross-client TypeScript API/data contracts.
- `apps/desktop/` — Tauri desktop host and Rust native capabilities.
- `apps/mobile/` — planned React Native client.
- `docs/` — product and engineering decisions.

The repository's current npm setup is intentionally preserved while the desktop scaffold is introduced. A package-manager/workspace migration should happen only with a regenerated lockfile and a passing clean install/build.

## Shared services

- Firebase Authentication: one Questborne identity across clients.
- Firestore: learning progress, player profile, settings and private Presence state.
- Vercel API: server-side business logic, identity verification, device pairing and integrations.
- Gemini: Gandalf and learning assistance.
- Spotify: separate opt-in OAuth integration, limited to currently-playing data required by Presence.

## Presence device strategy

- Windows desktop: opt-in native process/game detection; publish only the selected supported game, not a raw process inventory.
- Android: opt-in foreground app detection through Android Usage Access; match against a curated game package allowlist and avoid storing app-usage history.
- iOS: manual status and activity selection.
- Web: manual Presence controls and cross-device account settings.

## Delivery sequence

1. Preserve and stabilise the current web app; establish shared contracts and the desktop shell.
2. Build and test the Windows desktop experience, then implement native game detection and Spotify.
3. Build the React Native mobile app; implement Android detection and iOS manual Presence.
4. Add secure device pairing, revocation, sync conflict handling and cross-device notifications.
5. Add social Presence visibility only when friend relationships and privacy enforcement are ready.

## Security requirements

- Default Presence visibility is private.
- Detection is disabled until explicitly enabled on each device.
- Native companion credentials are device-scoped, revocable and stored as hashes server-side.
- Never collect raw process lists, notification contents, messages, keystrokes or screen contents.
- Device pause, sign-out and revocation must stop reporting promptly.
- Never expose private Presence records through a public Firestore query.
