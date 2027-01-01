# Questborne Presence

## Product architecture

Questborne Presence is one user-owned activity profile shared by first-party clients. Each client reports only activity the user has explicitly enabled.

### Clients
- Windows desktop companion (planned): detects supported running games only after the user enables process detection. It must provide pause, quit and per-game allow/deny controls.
- Android companion (planned): native app using Android Usage Access and UsageStatsManager after a clear explanation and a user-granted system permission. Detect only allowlisted game packages, not arbitrary app histories. Do not collect notifications, messages, contacts, screen contents or keystrokes. Respect background-execution limits.
- iOS (manual): users select a status and optional activity manually. Do not use private APIs or claim automatic detection.
- Questborne web: account and privacy control surface. Browser-only code cannot inspect desktop processes or reliably identify mobile foreground apps.
- Spotify (future): separate explicit OAuth consent and narrow currently-playing access only. Never request account passwords or collect listening history.

### Shared Presence record
The private Firestore collection _privateQuestbornePresence/{firebaseUid} stores status (online, studying, gaming, away, invisible), visibility (private, friends, public), optional activity, source, startedAt and updatedAt. It is server-only. The authenticated API verifies the Questborne session cookie and validates all writes.

The initial web implementation supports manual status only. Companion enrollment, device-scoped credentials, automatic detection, social visibility delivery and Spotify OAuth are not implemented yet.

## Companion authentication (next phase)
Do not reuse a long-lived Firebase ID token as a companion secret. Add device enrollment through a short-lived, single-use pairing code created in an authenticated Questborne web session. The companion exchanges it once for a revocable, device-scoped credential; store only a hash server-side. Scope credentials to one user and one device, rate-limit pairing and updates, rotate/revoke credentials, and accept only the fields needed for current Presence. Require TLS.

## Privacy defaults
- Default visibility is private.
- Detection is off until explicitly enabled on each device.
- Provide persistent pause/stop and device revocation controls.
- Do not store raw process lists or app-usage histories; store only the current approved activity and session timestamps.
- Invisible means no activity is published to other users.
- iOS remains manual unless Apple provides a supported public integration.
