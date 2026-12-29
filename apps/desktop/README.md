# Questborne Desktop

Native desktop client foundation built with Tauri 2 and Rust. The first target is Windows 10/11.

## Prerequisites

- Node.js 20.6+
- Rust stable toolchain and Cargo
- Microsoft C++ Build Tools (Visual Studio Build Tools)
- WebView2 Runtime (included on supported Windows 10/11 installations)

## Run from the repository root

Install the desktop CLI once:

```bash
npm install --prefix apps/desktop
```

Start the existing Questborne web/API development servers through the Tauri shell:

```bash
npm --prefix apps/desktop run dev
```

Build Windows installers:

```bash
npm --prefix apps/desktop run build
```

The first milestone packages the existing Questborne experience in a native Tauri application and exposes a minimal Rust runtime bridge. It is a foundation, not the finished desktop product: game detection, Spotify OAuth, desktop notifications, device pairing, native settings and a dedicated desktop layout remain future implementation work. Game detection must be opt-in and allowlist-based.
