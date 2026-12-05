<div align="center">

# wiremap

**See how a codebase is wired.**

Wiremap scans a team's repositories and draws the import graph grouped by folder, sorts every file by role, maps the routes a backend exposes to the frontend calls that reach them, and points at what needs attention: cycles, unused files, routes with no auth guard. An Ask assistant answers questions grounded in that graph.

![TanStack Start](https://img.shields.io/badge/TanStack_Start-oRPC-1a1b26?style=for-the-badge&logo=reactquery&logoColor=f7768e&labelColor=292e42) ![ts-morph](https://img.shields.io/badge/ts--morph-tree--sitter-1a1b26?style=for-the-badge&logo=typescript&logoColor=6b8fe0&labelColor=292e42) ![React Flow](https://img.shields.io/badge/React_Flow-ELK-1a1b26?style=for-the-badge&logo=react&logoColor=7dcfff&labelColor=292e42) ![PostgreSQL](https://img.shields.io/badge/Postgres-Neon-1a1b26?style=for-the-badge&logo=postgresql&logoColor=7dcfff&labelColor=292e42) ![License](https://img.shields.io/badge/license-AGPL--3.0-1a1b26?style=for-the-badge&labelColor=292e42)

<sub>Built on the <a href="https://github.com/sami999khan999/loadbearing-mini">loadbearing lite</a> kit: the same packages and rules, so a kit fix ports across as a file copy</sub>

[**Features**](#features) &nbsp;·&nbsp; [**Getting started**](#getting-started) &nbsp;·&nbsp; [**How it works**](#how-it-works) &nbsp;·&nbsp; [**Development**](#development)

</div>

<p align="center"><img src="docs/readme/divider.svg" width="100%" height="48" alt=""></p>

<h3 align="center">Features</h3>
<p align="center">A map of the code, and what's wrong with it.</p>

<table>
  <tr>
    <td width="33%" align="center" valign="top"><b>The import graph</b><br><sub>Every file and import, grouped by folder and laid out with ELK.</sub></td>
    <td width="33%" align="center" valign="top"><b>Roles</b><br><sub>Each file sorted by what it is: a route, a component, a model, a test.</sub></td>
    <td width="33%" align="center" valign="top"><b>Routes to calls</b><br><sub>The routes a backend serves, and the frontend calls that reach each one.</sub></td>
  </tr>
  <tr>
    <td align="center" valign="top"><b>What needs attention</b><br><sub>Import cycles, unused files, and routes without an auth guard.</sub></td>
    <td align="center" valign="top"><b>Ask</b><br><sub>Questions answered from the graph, on each organisation's own Gemini key.</sub></td>
    <td align="center" valign="top"><b>Everywhere you work</b><br><sub>The web app, a CLI, a GitHub Action, and a VS Code extension for the open file.</sub></td>
  </tr>
</table>

<p align="center"><img src="docs/readme/divider.svg" width="100%" height="48" alt=""></p>

<h3 align="center">Getting started</h3>
<p align="center">One container holds everything: database, cache, storage, mail, the app and the worker.</p>

> [!NOTE]
> Then sign up and create the GitHub App from Platform, GitHub. First steps, backups, upgrades and the Compose alternative are in <a href="docs/infra/self-hosted.md">docs/infra/self-hosted.md</a>; running it from source is <a href="docs/local-development.md">docs/local-development.md</a>.

```sh
docker run -d --name wiremap \
  -p 127.0.0.1:43000:43000 -p 127.0.0.1:48025:48025 \
  -v wiremap-data:/data prodigycorp/wiremap
# open http://localhost:43000
```

<p align="center"><img src="docs/readme/divider.svg" width="100%" height="48" alt=""></p>

<h3 align="center">How it works</h3>
<p align="center">A GitHub App lets it read the code; GitHub Actions run the scans.</p>

```mermaid
flowchart LR
  G["GitHub App"] --> R["Scan runner: GitHub Actions"]
  R -- "ts-morph, tree-sitter" --> W["Web app: TanStack Start, oRPC"]
  D["Dispatcher: Cloudflare Queues, Cron"] -- "signed jobs" --> W
  W --> P[("Postgres")]
  W --> S[("Redis, B2 storage")]
  W --> U["The graph: React Flow"]
```

<table>
  <tr>
    <td width="33%" align="center" valign="top"><b>Hosted</b><br><sub>The web app on Vercel, Neon Postgres, Upstash Redis, Backblaze B2, Better Auth.</sub></td>
    <td width="33%" align="center" valign="top"><b>Dispatcher</b><br><sub>A Cloudflare Worker that turns queue messages and cron ticks into signed requests.</sub></td>
    <td width="33%" align="center" valign="top"><b>Self-hosted</b><br><sub>The same app in one container, with Postgres, Redis, storage and mail inside.</sub></td>
  </tr>
</table>

<p align="center"><img src="docs/readme/divider.svg" width="100%" height="48" alt=""></p>

<h3 align="center">Development</h3>
<p align="center">Node 24+, pnpm 11.21+ and Docker; the full walk-through is in <a href="docs/local-development.md">docs/local-development.md</a>.</p>

```sh
pnpm install
cp .env.example .env                   # then set AUTH_SECRET
pnpm infra:up && pnpm db:migrate && pnpm db:seed
pnpm dev                               # web + worker, http://localhost:43000
pnpm check:architecture && pnpm typecheck && pnpm lint && pnpm test
```

```
apps/          web, worker, dispatcher, cli, action, vscode
packages/      the kit's layered packages, each with its own docs/
docs/ai/       the agents' task router, rulebook and run books
docs/infra/    the running stack, self-hosting, publishing
docs/plans/    the live plan
AGENTS.md      what a coding agent reads first
```

<p align="center"><img src="docs/readme/divider.svg" width="100%" height="48" alt=""></p>

<h3 align="center">wiremap</h3>
<p align="center"><a href="#wiremap">Back to top</a> &nbsp;·&nbsp; <a href="docs/infra/self-hosted.md">Self-hosting</a> &nbsp;·&nbsp; <a href="docs/plans/WIREMAP-PLAN.md">The plan</a> &nbsp;·&nbsp; <a href="AGENTS.md">For agents</a></p>
<p align="center"><sub>Made by <a href="https://github.com/sami999khan999">sami999khan999</a> &nbsp;·&nbsp; <a href="LICENSE">AGPL-3.0</a></sub></p>
