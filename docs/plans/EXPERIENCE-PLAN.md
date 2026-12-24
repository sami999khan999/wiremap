---
title: Experience and desktop plan — a fast map, a better experience, and a desktop app
updated: 2026-12-24
owner: sami
schema: plan/v1
source: owner request 2026-12-24 ("improve the ui … make the diagram performant … it will also have a desktop app … build for windows and linux")
---

# Experience and desktop plan

> Status: `[ ]` todo, `[~]` in progress, `[x]` done.
>
> - [x] Part 1. The diagram
> - [~] Part 2. The experience. Left: a last look at 390 px dark, keyboard only, reduced motion
>   and a slow network.
> - [~] Part 3. The code reader. Rust, Laravel Rust and the fixes are in, and so is version 2 of
>   the graph. Left: the explorer's names, legend and lines for the new kinds, the analyzer's docs,
>   cycles in Compare without `lazy` edges, and a check against real projects.
> - [~] Part 4. The desktop app. The Linux app opens local folders offline, with the map and
>   insights ([`apps/desktop`](../../apps/desktop/docs/index.md)). Left: Compare, opening a file in the
>   editor, signing in to a server, Windows, the AppImage and rpm, and `desktop.yml`.

## Context

Wiremap (`~/code/wiremap`) shows how a codebase is wired. It works, but three things hold it back:

- **The diagram is slow by design.** Every folder, file and line is a page element (React Flow), and pointing at one rebuilds all of them (`graph-canvas.tsx`). DevFlow paints its database diagram on one canvas, from a worker.
- **Small things feel rough.** Pages go blank while loading, panels pop in, nothing can be undone.
- **It needs a server and a database**, even to look at a folder on your own computer.

**What you decided**

| Question | Answer |
|---|---|
| Look | **Wiremap keeps its own look.** It takes DevFlow's good habits and small touches, not its appearance |
| Desktop app | Local folders with no account, and signing in to a wiremap server. Windows and Linux, DevFlow's stack (Tauri 2) |
| Code reader | Rust, Laravel Rust and the fixes made in DevFlow go back into wiremap |

**What stays as it is:** the theme (its primary went from violet to steel blue on 2026-12-24) and the other themes, the twelve colours, Inter and JetBrains Mono, the sidebar and page layouts, and all features.

## Part 1. The diagram

Copy DevFlow's board into `packages/diagram` and draw it in wiremap's own colours and fonts. The source is the branch `code-map` in `~/code/dev-flow-code-map`:
- `src/features/databases/diagram/`: `board.ts`, `paint.ts`, `paint.worker.ts`, `layout.ts`, `place.ts`
- `src/features/local/map/model.ts`: folders as cards, moving neighbours aside, lighting up connections
- `packages/code-map/src/graph/folders.ts`: grouping folders

What changes for the user:
- A folder is a card. Opening it lists its files as rows, and a very big folder opens into its subfolders.
- Pointing at something lights up its connections without redrawing the rest.
- Places, zoom and open folders are remembered. "Arrange again" resets them.
- With many connections, folders are placed at once. ELK took 33–45 s on DevFlow's own map with a big folder open.

What must not be lost:
- comment counts and pins, dashed lines for guesses, colours for imports, injections and API calls, impact distance, role filter, minimap
- **old links and saved views**: every URL parameter keeps its meaning. A link with open folders but no depth is read at depth 2, as today
- the keyboard: arrows move, `+` `-` `0` zoom, and Find and the side panel list everything as text

The app passes the worker in, as `-graph-layout.ts` already does for ELK, so `feature` stays free of bundler details. Remove `@xyflow/react`, `graph-nodes.tsx`, `graph-edge.tsx` and `explorer-layout.ts` once nothing uses them. Credit Liam ERD (Apache-2.0) in a NOTICE, because DevFlow's diagram follows it.

**Goal:** 60 frames a second while moving a map of 1,800 files with folders open. I measure today's version first, so the gain is a number.

## Part 2. The experience

Fixed once in `packages/ui`, so every page gets it. Each row is a gap I found in the code.

| DevFlow's habit | Wiremap today | Change |
|---|---|---|
| The page never goes blank | Six project pages show nothing while loading (`p/$project/*.tsx`), others say "Loading" | Name and tabs show at once; only the waiting part changes |
| Loading never flickers | Skeletons appear instantly and vanish | Shown only after a short wait, then held briefly; the last row count is remembered |
| Panels move both ways | Menus, dialogs, tooltips and selects pop in and out | Short open and close motion, faster closing; only a fade under reduced motion |
| Changes can be undone | No messages after an action, no undo | A toast part. Undo where the server allows it; a question first where it doesn't |
| Buttons answer a press | Colour change only | A small sink on press, and a spinner that keeps the button's width |
| Long text stays readable | 31 cut-offs with "…", some with the browser's own tooltip | A soft fade, and the full text in wiremap's tooltip |
| Long lists have search | `Select` has none | Search from 8 options on |
| No browser date boxes | Three native date fields | One date picker in the style of the other fields |
| Tables do some work | No sorting, header scrolls away | Sorting where it helps, sticky header, edge fades on narrow screens |
| Tabs slide | They jump | A sliding marker on tabs and segmented controls |
| Ctrl+K goes anywhere | Only in docs and the graph | One search for projects, pages and actions |
| Easy to tap and read | 10–11px text in the explorer and menus; small targets | 12px at least; 44px targets on touch |
| Empty and failed say what to do | Mixed | Each has a next step; a failed box doesn't take the page down |

The explorer's side panels get the most care: grouped facts, one clear main action, and a sheet on phones.

## Part 3. The code reader

- Bring the changes back from `packages/code-map` into `packages/analyzer`, `graph` and `contracts`, rewritten to wiremap's rules. About 30 files differ.
- The graph file becomes version 2 (new language, framework and connection kinds). **Readers accept 1 and 2**, so saved scans still open. An older CLI or VS Code extension says it needs an update.
- Keep wiremap's optional `--artisan` in the CLI. The desktop app never uses it.

## Part 4. The desktop app

New `apps/desktop`, following `docs/setup/30-desktop-app.md`, which already reserves this place.

```
page (feature + ui) ──▶ Tauri (Rust) ──▶ helper (Node.js + code reader) ──▶ your folder
        └──────────── signed in ────────────▶ your wiremap server
```

- **Home:** recent folders and "Open folder". Once signed in, the server's projects are listed too.
- **A local folder:** map, insights, routes and compare with a branch or commit. It is read again when files changed, and a file opens in your editor. Works offline.
- **A server project:** map with comments and Ask, insights, compare and scans. Settings, members and platform pages open in the browser.
- **Reading folders:** a Node.js that ships with the app, as in DevFlow (`helper.rs`, `build-desktop.mjs`), with the logic of `map.js` and `mapScan.js`. Only folders picked in the system's own dialog can be read. Nothing in a project is run, and your files, branches and worktrees stay untouched.
- **Signing in:** you enter the server's address, the app shows a code, and you approve it in the browser. This works with every sign-in method, and no password is typed into the app. It uses Better Auth's device sign-in, which I check against the installed version first, and needs one new table and one page. The token is kept in the system's keychain.
- **The server** must accept the app: add the two desktop addresses to the Docker image's default allowlist (`wiremap-env.mjs`).
- **Its window:** size and place are remembered, one copy runs at a time, and it follows the system theme.

**Builds, 64-bit Intel/AMD**

| System | Files | Where |
|---|---|---|
| Linux | AppImage, deb, rpm | this computer, and GitHub |
| Windows | installer (`.exe`) and MSI | GitHub's Windows machine |

DevFlow's Windows app ships without its helper, so bundling Node.js on Windows is new work here. A new `desktop.yml` builds both systems for a version tag or by hand, and tests that the packaged helper can read a folder on each.

## Order

1. Diagram → 2. Experience → 3. Code reader → 4. Desktop. Each is usable by itself. The desktop app comes last because it shows the results of the other three.

## Rules I follow

- Branch `experience-and-desktop`. Nothing is tagged or published without the owner.
- **Wiremap's commits carry no co-author or "generated with" line**; its own rules say so. Conventional commits, one per layer.
- Wiremap's rulebook: only the twelve colours, `//` comments of two lines at most, copy in the message files, versions in the catalog.
- The plan is copied to `docs/plans/`, and the docs that change are updated with each part.
- DevFlow's `code-map` branch is only read. It stays unmerged until you say so.

## Risks

| Risk | What I do |
|---|---|
| Windows can't be tried on this computer | GitHub's Windows machine builds it and runs the helper; you open it once before a release |
| Windows warns about an unsigned installer | Same as DevFlow; signing needs a paid certificate |
| The app is larger, because Node.js ships with it | Same choice as DevFlow; I report the real size |
| Canvas text can't be read by screen readers | Everything on it is also in Find and the side panel |
| Device sign-in is new security code | Short-lived codes used once, limited attempts, and its own tests |

## Verification

- **Written with each part:** the board's model (old links, grouping, lighting up), the new `ui` parts, reading version 1 and 2 graphs, the helper (only chosen folders, repo unchanged after Compare), and device sign-in.
- **At every step:** typecheck, lint, `check:architecture` and `check:contrast`. Full test suites only when you ask, as you prefer.
- **By hand:**
  - Diagram: frame times before and after on the same 1,800-file map, and old links and saved views.
  - Pages: 1280 and 390 px, light and dark, keyboard only, slow network, reduced motion.
  - Code reader: hrm, renovo, open-bazar and a Laravel Rust app give the same results as in DevFlow.
  - Desktop: install the Linux build, open a folder offline, then sign in to a local server and open a project.
