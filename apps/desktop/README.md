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

The first milestone is a native Tauri shell with a minimal Rust runtime bridge. It is not yet a shippable standalone client: the current web API authenticates with same-origin HttpOnly cookies, so native API transport and device authentication must be implemented and tested before a production package can sign in reliably. Do not put server secrets in the desktop bundle. Game detection, Spotify OAuth, desktop notifications, device pairing, native settings and a dedicated desktop layout are also future implementation work. Game detection must be opt-in and allowlist-based.
