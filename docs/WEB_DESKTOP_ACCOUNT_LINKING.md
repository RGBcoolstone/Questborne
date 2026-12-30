# Questborne Web + Desktop Account Linking

## Product behavior

Questborne Web and Questborne Desktop are first-party clients of one Questborne account. They share the Firebase user identity. Desktop remains a native Tauri application, not a website wrapper.

The web app is the trusted approval surface for pairing a new desktop device. The desktop app never asks the user to type their Questborne password into a native pairing dialog.

## Pairing protocol

1. Desktop generates a cryptographically random, one-time pairing verifier and sends it over HTTPS. The server stores only its SHA-256 hash.
2. The API creates a five-minute pairing record and returns an eight-character approval code. Desktop displays that code and opens the Questborne web approval screen in the system browser.
3. The user signs into Questborne Web using the existing supported sign-in methods (email/password or Google) and explicitly approves the matching code. Approval requires a verified HttpOnly web session, same-origin validation, and a recent sign-in (within 15 minutes), with per-IP attempt limits.
4. The server moves the pairing record through an atomic approval state, creates the linked-device record, and only then makes the pairing available to poll. This avoids a race where a desktop could poll before its device record exists.
5. Desktop polls with the pairing ID and original verifier. The server compares verifier hashes in constant time and returns a Firebase custom token only once. The pairing record is then consumed.
6. Desktop exchanges the custom token with Firebase Auth. Firebase Auth stays in memory only. The refresh credential is stored in Windows Credential Manager through native Rust code; it is not written to browser storage, local JSON, logs, or URLs.
7. On startup, native Rust retrieves the refresh credential and posts it over HTTPS to the consolidated API. The server exchanges it with Firebase Secure Token, verifies the ID token and device claims, checks that the device is still active, and returns a new custom token. The refresh credential is never returned to the webview.
8. The desktop can revoke itself before signing out. Questborne Web Settings lists linked devices and lets the account owner revoke any device. Revoked devices are rejected by session restoration and by API routes using `requireDesktopUser`.

All desktop auth and device-management actions are consolidated in `api/desktop.ts` so the project stays within Vercel Hobby's serverless-function limit. The route exposes action-based POST operations and GET/DELETE device-management operations.

## Security requirements

- Pairing verifier: at least 256 bits of cryptographic randomness; store only a SHA-256 hash server-side.
- Pairing code: high entropy, five-minute TTL, attempt limits, and per-IP rate limits.
- Pairing records: private Firestore collection, server-only access, atomic state transitions, and expiry cleanup.
- Approval: authenticated web session, same-origin validation, recent sign-in, clear device identity, and explicit confirmation.
- Polling: constant-time verifier comparison, rate limiting, and no token delivery before approval.
- Token delivery: one-time only; never place tokens in URLs, analytics, or logs.
- Storage: Windows Credential Manager for the refresh credential. Firebase Auth uses in-memory persistence; do not store refresh credentials in settings.json or browser storage.
- Revocation: server-side device records; all future desktop cloud API routes must use `requireDesktopUser` so revocation is enforced on every request.
- Transport: HTTPS only in production. Never embed Firebase Admin credentials or other server secrets in the desktop client. The desktop retrieves only public Firebase client configuration from the consolidated API.
- Presence and learning data: resolve account identity from verified tokens, never from a client-supplied UID.

## Shared data behavior

- Learning progress, XP, quests, saved courses and account profile continue to use the existing Firebase UID and cloud data model.
- Shared cloud sync is not implemented yet. When added, use authenticated Bearer-token API routes guarded by `requireDesktopUser`.
- Presence sync is not implemented yet. When added, include source platform and device ID in validated updates.
- Avoid last-write-wins overwrites of unrelated learning state; use field-level or transactional updates where needed.
- Presence visibility must be enforced server-side. A stored friends/public setting does not itself implement social delivery.

## Implementation status

- [x] Consolidated pairing API: create, approve, poll, restore, revoke, public Firebase config, linked-device list, and web device revocation.
- [x] Authenticated web approval with same-origin checks and recent-authentication enforcement.
- [x] Desktop pairing UI, system-browser launch, polling, and one-time Firebase custom-token exchange.
- [x] Windows Credential Manager storage and native refresh-token restoration.
- [x] Device list and revoke controls in Questborne Web Settings.
- [ ] End-to-end Windows tests: approve, cancel, expiry, replay, wrong verifier, revoked device, offline/reconnect.
- [ ] Authenticated cloud learning-state sync and shared Presence.
- [ ] Windows installer smoke test, code signing, and automatic updates.

Do not represent account linking or the desktop installer as release-ready until the Windows end-to-end tests pass. The feature branch also needs to be merged before the production desktop build can use the production API.
