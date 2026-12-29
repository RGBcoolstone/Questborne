# Questborne Desktop

Questborne Desktop is a standalone Tauri 2 + Rust application with its own React frontend. It does **not** load the Questborne website build. The initial target is Windows 10/11.

## Prerequisites

- Node.js 20.6+
- Rust stable toolchain and Cargo
- Microsoft C++ Build Tools (Visual Studio Build Tools)
- WebView2 Runtime (included on supported Windows 10/11 installations)

## Run from this directory

```bash
cd apps/desktop
npm install
npm run tauri:dev
```

## Build a Windows installer

```bash
npm run tauri:build
```

The first milestone includes a native runtime bridge and native, device-local Presence preference storage. Presence is **not yet synced** to a Questborne account or friends. Game detection, Spotify OAuth, desktop notifications, device pairing, native account authentication and a dedicated learning experience remain future work.

The existing web app and its authentication flow are untouched. The desktop client must receive its own secure account/device authentication and API transport before it can use authenticated cloud features. Never embed server secrets or ask for third-party passwords in the desktop app.

Game detection must be opt-in and allowlist-based. The app must not collect raw process history, keystrokes, screenshots or message contents.
