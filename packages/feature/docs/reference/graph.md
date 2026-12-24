---
title: Graph explorer
description: How the explorer turns a GraphDocument into a canvas — the view model, the layout, the URL state, saved views — and the budget it is held to.
---

# Graph explorer

`GraphExplorer` (`feature/src/graph/`) has three panes, and fills the viewport under the shell:
- **left:** roles, with their tones and counts;
- **middle:** the canvas;
- **right:** the overview, or the selected node's detail.

It renders a [`GraphDocument`](../../../contracts/docs/reference/graph.md) the route fetches
through `ScanQueries.graph` and `ScanQueries.document`:
1. a five-minute signed URL;
2. the gzipped file;
3. `DecompressionStream`, then the parsed document.

The file is cached by scan id for good, since a graph never changes. A version this build cannot
read shows "scan again" rather than failing.

## The view model

`ExplorerModel.build(document, state)` is pure and linear in files plus edges:
- **Folders** come from [`FolderCut`](../../../graph/docs/reference/folder-cut.md): by size, or by
  their first `depth` segments (2 is `src/users`). Each one shows its file count, the edges crossing
  it in and out, and its commonest role as a badge.
- **An expanded folder** lists its files, each with its role's tone and its own in and out counts.
  One with more than 30 files and folders in it is taken apart into those folders instead.
- **Edges** are aggregated between whatever is visible: a folder, or a file of an expanded folder.
  - Each edge counts the imports it stands for. Its stroke thickens with the count.
  - An `inject` edge takes the warning tone and an `api` edge the primary tone; an import is muted.
  - An edge with any uncertain member is dashed.
- **Dimming:**
  - a role highlight dims every file of another role, and every folder with none of that role;
  - "Show them on the map", under "If this file changes", dims everything outside the selected
    file's transitive dependents, and numbers each dependent by its distance.
- **Filters** keep one folder or one repository.

`tests/graph/explorer.spec.ts` builds a 5,000-file view in the budget of one second. Locally it
takes tens of milliseconds.

## The side panel

`PanelSection` draws each part under its heading, and `PanelFacts` the numbers a panel opens with.
- **Files** are a name over its folder. A name many files share, such as `index.ts`, brings the
  folder that sets it apart.
- **Routes** past a dozen are folded by the paths they share (`RouteGroups`); the ones that share
  nothing come last, under "Other paths".

## The map

`ExplorerDiagram` turns the view into cards, rows and ties, and
[`@loadbearing/diagram`](../../../diagram/docs/index.md) paints them. `ExplorerStage` keeps each
folder where the viewer left it:
- Places, zoom and open folders are kept in the browser, per project and per grouping. "Arrange
  again" forgets the places. Open folders come back only on a bare link; any other link wins.
- Opening a folder moves the ones under it aside. Closing it brings them back.
- Another set of folders is arranged: with ELK when there are few connections, otherwise by how the
  folders are tied. Until ELK answers, for at most 1.5 seconds, the map says so.

The app supplies both workers from `apps/web/src/route/-graph-layout.ts`: `painter`, which paints
the map, and `layout`, which runs ELK. Without `layout` the folders are spread instead.

A click on the map selects and never moves it. A click in a list brings the file into view, opening
the folders around it first.

## State in the URL

`ExplorerUrl` maps the state to short search parameters:
- `depth`, 0 for automatic;
- `open`, the expanded folders;
- `role`, `folder` and `repo`;
- `sel`, the selected node, which is brought into view on first paint;
- `impact`.

A link with `open` or `sel` and no `depth` means depth 2: that was the default before folders were
grouped by size, and saved views and sent links rely on it.

Only what differs from the default is written, so **any URL is a shareable view**, and an
untouched explorer has a bare URL. `scan` picks a scan other than the latest.

## Saved views

A saved view is a name and the explorer's query string, stored in `graph_views`.
- Anyone who can read the project can list and save views.
- A view is removed by its author, or by someone holding `project.settings.manage`.
- Deleting a project sweeps its views, with its scans (`PurgeProjectUseCase`'s tenant-row sweeps).

## Insights, impact and compare

`/p/$project/insights` reads the latest scan's `insights`:
- the most depended-on files;
- each cycle, drawn as a ring beside its members;
- routes without a guard;
- unused files and exports.

Every path links into the explorer with the file selected and its folder open (`ExplorerUrl.select`).

**Change impact** (`ImpactExplorer`) takes one file. The file is in the URL as `?file=`.
- It lists the file's transitive dependents by distance. `api` edges are left out, because a call
  reaching a route is not an import.
- It lists every route whose handler is among them.

**Compare** (`/p/$project/compare?a=&b=`) diffs two succeeded scans in the browser with
`GraphDiff.between`, the diff the server uses for findings. It shows files, imports and routes
added and removed, and cycles introduced and fixed. By default it compares the latest scan with the
one before it. The scan picker labels each scan with its branch, so two branches' latest scans are
a comparison too.
