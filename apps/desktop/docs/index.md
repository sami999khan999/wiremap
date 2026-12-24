---
title: wiremap desktop
description: The desktop app — what it does, how a folder is read, and how it is built and installed.
---

# wiremap desktop

`apps/desktop` opens a folder of code on this computer and shows its map and insights. It needs no
account, no server and no network. It is built for 64-bit Linux so far.

```
page (feature + ui) ──▶ Tauri (Rust) ──▶ the CLI, on a Node.js that ships with the app ──▶ the folder
```

- **The page** is the web app's own `GraphExplorer`, `ImpactExplorer` and `InsightsOverview`.
- **The Rust side** has four commands: list, pick, forget and read a folder. The page can only name
  a folder that was picked in the system's own dialog, and the list is kept in `folders.json` in the
  app's data folder.
- **The reading** is `wiremap analyze` from [`apps/cli`](../../cli/docs/index.md), the same bundle npm
  gets. `--artisan` is never passed, so nothing of the project is run. A folder is read each time it
  opens and on "Read again"; no graph is kept.

## Building and installing

You need Rust and Tauri's Linux packages (`webkit2gtk-4.1`, `librsvg2`). Run
`pnpm build:packages` first on a clean clone.

```bash
pnpm --filter @loadbearing/desktop app:build            # the helper, the page, then a .deb
pnpm --filter @loadbearing/desktop app:install          # for this user, under ~/.local, without root
pnpm --filter @loadbearing/desktop app:install --remove
pnpm --filter @loadbearing/desktop app:dev              # a window that reloads
```

`build-helper.mjs` downloads the pinned Node.js once and checks its sum. A new Node.js version means
changing both there.

### Windows, from Linux

```bash
rustup target add x86_64-pc-windows-msvc
cargo install cargo-xwin --locked                       # fetches Microsoft's libraries on first use
pnpm --filter @loadbearing/desktop app:build:windows    # an NSIS installer, for one user, without admin
```

It also needs `clang`, `lld`, `unzip` and `makensis` (NSIS) on the PATH. The installer lands in
`src-tauri/target/x86_64-pc-windows-msvc/release/bundle/nsis/`. It is **not signed**, so Windows
warns before it runs, and it fetches WebView2 when the computer has none. Both builds fill the same
`src-tauri/helper/`, so run them one after the other.

## Not built yet

Comparing with a branch or commit, opening a file in your editor, signing in to a server, macOS,
and a release workflow. They are Part 4 of
[the experience plan](../../../docs/plans/EXPERIENCE-PLAN.md).
