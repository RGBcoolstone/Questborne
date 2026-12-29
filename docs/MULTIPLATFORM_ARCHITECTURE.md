# Questborne Multi-Platform Architecture

## Product surfaces

| Surface | Technology | Responsibility |
| --- | --- | --- |
| Web | Existing React + Vite application at the repository root | Full browser learning experience |
| Desktop | Independent React + Vite frontend in `apps/desktop`, packaged with Tauri 2 and Rust | Native Windows companion, local Presence preferences, game detection and desktop integrations |
| Mobile | Planned Expo / React Native app in `apps/mobile` | Android companion detection and iOS manual Presence controls |
| Shared services | Existing Firebase project and authenticated Vercel API | Account identity, learning progress, settings, Presence sync and AI services |

The web app remains at the repository root. Desktop and mobile must not be implemented as thin wrappers around the website.

## Authentication and device trust

The current web API uses same-origin HttpOnly cookies. A Tauri window has a different application origin, so the desktop client must not assume that browser cookie authentication will work.

The native clients will use an explicit device-pairing flow:
1. The user signs in through a supported Questborne account flow.
2. The signed-in user approves a short-lived, one-time pairing code.
3. The companion exchanges the code for a device-scoped, revocable credential.
4. The credential is stored using the operating system's secure credential storage.
5. The user can see and revoke each paired device from account settings.

Do not store Firebase service-account keys, server secrets, Miva portal passwords, or third-party passwords in a client bundle. Do not reuse a long-lived browser token as a companion secret.

## Presence privacy

- Desktop game detection is opt-in and allowlist-based.
- Users can pause detection globally or exclude a specific game.
- Detection should retain only the approved activity and timestamps needed for Presence, not a raw process history.
- Android detection requires the user to grant Usage Access explicitly and should inspect only approved game packages.
- iOS uses manual activity controls; do not promise automatic cross-app game detection through unsupported APIs.
- Spotify integration requires a separate OAuth consent flow with the narrow currently-playing permission. Never ask for a Spotify password.
- Presence visibility and device detection controls must be independently configurable.

## Delivery sequence

1. **Desktop foundation:** standalone UI, Rust runtime bridge, native settings persistence and a repeatable CI check.
2. **Desktop account connection:** secure device pairing, authenticated API transport and cloud settings sync.
3. **Desktop Presence:** allowlisted Windows game detection, pause/deny controls and notifications.
4. **Spotify:** OAuth connection and currently-playing display.
5. **Mobile foundation:** Expo app, shared account flow and device settings.
6. **Android companion:** explicit Usage Access flow and allowlisted game detection.
7. **iOS companion:** manual Presence, settings and notifications within platform limits.
8. **Shared polish:** soundscapes, cross-device sync, release packaging, accessibility and performance.

A milestone is complete only after its build and behavior are tested. UI placeholders must remain clearly labelled until the backing integration exists.
