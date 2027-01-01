# Questborne Desktop

Questborne Desktop is a Windows-first Tauri 2 + Rust companion with a separately bundled React frontend. It targets Windows 10/11 x64.

## Build requirements

- Node.js 20+
- Rust stable (MSVC target)
- Microsoft C++ Build Tools
- WebView2 Runtime (normally present on supported Windows 10/11 systems; the installer uses Tauri's bootstrapper fallback if it is missing)

## Development

```powershell
cd apps/desktop
npm install
npm run tauri:dev
```

## Build a Windows installer

```powershell
npm run tauri:build
```

The release workflow builds both NSIS and MSI packages on a Windows runner. It creates a draft release for verification; it does not publish the release automatically.

## Native foundations

- Tauri 2 native runtime and device-local settings.
- Windows Credential Manager integration for Firebase refresh credentials. Firebase Auth uses in-memory persistence only; refresh credentials are not written to browser storage or `settings.json`.
- System-browser opening through the Tauri opener plugin.
- Presence defaults to Invisible and remains local until account pairing and cloud sync are completed.

## Not release-complete yet

The desktop pairing UI now creates a one-time challenge, opens web approval, polls for approval, exchanges the Firebase custom token, and stores the refresh credential in Windows Credential Manager. Startup restoration retrieves that credential natively and asks the server to validate the linked device before returning a fresh custom token. This flow still needs full Windows end-to-end testing. Web account settings now list and revoke linked desktop devices, and the desktop includes revoke-and-sign-out. Authenticated cloud sync remains outstanding. Spotify, opt-in Windows game detection, soundscape playback, desktop notifications, and auto-updates are also not yet complete.

Never embed Firebase Admin credentials or other server secrets in the desktop client. Never ask users for their Miva portal password or third-party account passwords. Game detection must be opt-in and allowlist-based; do not collect raw process history, keystrokes, screenshots, or message contents.
