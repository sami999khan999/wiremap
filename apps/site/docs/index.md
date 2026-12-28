---
title: "@loadbearing/site"
description: wiremap's public page as a Cloudflare Worker, with the desktop app's download behind an email.
---

# `@loadbearing/site`

Live at https://wiremap.prodigycorp.workers.dev. The page is static (`index.html`, `privacy.html`),
in wiremap's own theme from `packages/ui`. The Worker answers the rest:

| Path | What |
| --- | --- |
| `/api/email` | Saves the email a download asks for, and sets the `wm_email` cookie |
| `/download/windows`, `/download/deb`, `/download/tar` | Counts it, then sends the file from R2, or redirects to the copy on GitHub when R2 has none. Without the cookie: back to the page, which asks |
| `/stats` | Download counts and the emails. Any user name, and the `STATS_PASSWORD` secret |

**The app's files are kept twice.** Downloads come from the private R2 bucket `wiremap-downloads`, under
`<version>/`. The same files are in the GitHub release tagged `desktop-v<version>`, not `v<version>`,
because that publishes the Docker image. `app:release` writes both, and older versions stay. The
release is public, so the email form asks but can't enforce, and `/stats` misses downloads made there.
The page, the Worker, and the emails and counts in D1 (`wiremap-site`) are on Cloudflare too.

**The live map is the app's own**, `GraphExplorer`, over `public/demo/graph.json`: a small Next.js
shop that `build-sample.mjs` writes to a temporary folder and reads with the CLI (build
`apps/cli` first). Its code is fetched only when someone opens it. The pictures in `public/image/`
are of the same reading, so take them again when the shop changes.

**The board at the top is not that component.** It is part of the same shop laid out by hand in
`src/client/board-plan.ts`, which the build turns into HTML. `motion.ts` moves everything that
follows the scroll or the pointer; with reduced motion the board lies flat and lit, and nothing
is hidden.

## Shipping a new version of the app

1. Raise `version` in `apps/desktop/package.json`.
2. `pnpm --filter @loadbearing/desktop app:build:windows`, then `app:build` and `app:pack`. The
   first needs `cargo-xwin` and `makensis` on the PATH; see the desktop app's own page.
3. `pnpm --filter @loadbearing/site app:release`.
4. Set `VERSION` in `wrangler.toml`, then `pnpm --filter @loadbearing/site run deploy`.

The release comes before the deploy: the page offers a version the moment it is live. Build on the
oldest system the page promises. The app needs the C library it was built against or newer, and
a build that asks for more than 2.39 no longer runs on Ubuntu 24.04.

## Working on it

`pnpm run dev` serves the page alone. `pnpm run preview` adds the Worker, once
`pnpm run db:local` has made its table; put `STATS_PASSWORD=…` in `.dev.vars` to open `/stats`.
