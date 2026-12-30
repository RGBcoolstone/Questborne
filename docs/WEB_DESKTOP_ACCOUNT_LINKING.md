# Questborne Web + Desktop Account Linking

## Product behavior

Questborne Web and Questborne Desktop are first-party clients of one Questborne account. They share the Firebase user identity and cloud-backed learning state. Desktop remains a native Tauri application; it must not be a website wrapper.

The web app is the trusted approval surface for pairing a new desktop device. The desktop app must never ask the user to type their web password into a native pairing dialog.

## Pairing protocol

1. Desktop generates a cryptographically random, one-time pairing verifier and sends only its hash to the pairing API. The API creates a short-lived pairing record (maximum five minutes) with a random pairing ID and device metadata. The raw verifier remains on the desktop.
2. Desktop displays a short human-readable pairing code and opens the Questborne Web account device page in the system browser.
3. The user signs into Questborne Web using the existing supported sign-in methods (email/password or Google) and explicitly approves the pending device. The approval endpoint requires the existing verified HttpOnly web session, same-origin checks, CSRF protection, and a recent-authentication check for sensitive account actions.
4. The server atomically marks the pairing record approved for the authenticated Firebase UID. Pairing records are single-use, expire automatically, and cannot be approved twice.
5. Desktop polls using the pairing ID plus the original verifier. The server validates the verifier hash and returns a short-lived Firebase custom token only once after approval. The pairing record is then consumed.
6. Desktop exchanges the custom token with Firebase Auth. The Firebase refresh credential is stored in Windows Credential Manager via the native OS credential store; it is never written to local JSON, logs, or the app's web storage.
7. Desktop obtains Firebase ID tokens from Firebase Auth and calls cloud APIs using an explicit Bearer token transport. API middleware verifies ID tokens and revocation status. Existing cookie-only web routes remain cookie-only until individually and deliberately adapted.
8. Web account settings list paired devices (friendly name, platform, created/last-seen timestamps) and allow revocation. Revocation invalidates the device session and prevents future token refresh/use. Device credentials must be scoped and revocable; never share the web session cookie with desktop.

## Security requirements

- Pairing verifier: at least 256 bits of cryptographic randomness; store only a SHA-256 hash server-side.
- Pairing code: high entropy, short TTL, strict attempt limits, rate limits, and no user enumeration.
- Pairing record: private Firestore collection, server-only access, atomic state transitions, TTL cleanup.
- Approval: authenticated web session, same-origin validation, CSRF protection, clear device identity and explicit confirmation.
- Polling: constant-time verifier comparison where practical, rate-limited, and no tokens before approval.
- Token delivery: one-time only, no token in URLs, query strings, analytics, or logs.
- Storage: OS credential vault (Windows Credential Manager; macOS Keychain; Linux Secret Service) through a vetted native credential-store integration. Do not store refresh tokens in settings.json or browser localStorage.
- Revocation: server-side device record and token revocation; provide a user-visible revoke action.
- Transport: HTTPS only in production. Never embed Firebase Admin credentials or other server secrets in desktop/mobile clients.
- Presence and learning data: resolve account identity from verified tokens, never from a client-supplied UID.

## Shared data behavior

- Learning progress, XP, quests, saved courses and account profile continue to use the existing Firebase UID and cloud data model.
- Presence is stored once per Firebase UID and can be updated by web or a paired desktop device. Include the source platform and device ID in validated updates.
- Use Firestore listeners or a controlled refresh strategy for cross-client updates. Avoid last-write-wins overwrites of unrelated learning state; use field-level or transactional updates where needed.
- Presence visibility must be enforced server-side. A stored friends/public setting does not itself implement social delivery.

## Implementation sequence

1. Pairing API foundation and authenticated web approval screen (implemented; end-to-end test still required).
2. Desktop pairing UI, system-browser launch, polling, and one-time custom-token exchange (implemented).
3. Windows Credential Manager storage and native refresh-token restoration through a server-verified, device-revocation-aware endpoint (implemented; end-to-end test still required).
4. Bearer-authenticated API middleware with per-device revocation checks.
5. Device list and revoke UI in Questborne Web.
6. Shared Presence synchronization and conflict-safe learning-state sync.
7. Windows installer and end-to-end tests: approve, cancel, expire, replay, wrong verifier, revoke, offline/reconnect, and simultaneous web/desktop updates.

## Current state

The repository now contains `api/desktop-pairing.ts` with create, approve, poll, and cancel actions, plus a signed-in web approval screen at the `?desktop-pair=<pairingId>` route. Pairing records and device records are written to private Firestore collections through the Admin SDK. The desktop client does not yet initiate or complete pairing; the friendly code is generated but not yet shown/verified by a desktop UI. There is no native Firebase sign-in, OS credential-vault storage, Bearer API middleware, device list/revocation flow, or cross-client sync yet. Rate limiting, recent-authentication enforcement, and end-to-end tests remain outstanding. Do not represent account linking as usable until these are implemented and tested.
