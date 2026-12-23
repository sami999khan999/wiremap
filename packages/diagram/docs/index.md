---
title: "@loadbearing/diagram"
description: The map wiremap draws — cards, rows and the lines between them — painted on one canvas from a worker, with no React and no dependency.
---

# `@loadbearing/diagram`

Draws a map of cards on one canvas. It knows nothing about code: a caller hands it cards with
rows, and ties between them.

| | |
| --- | --- |
| **Package** | `@loadbearing/diagram` (private) |
| **Depends on** | nothing |
| **Environment** | the browser. `DiagramWorker` runs in a web worker, and the layout runs anywhere |
| **Exports** | `Diagram`, `DiagramEmphasis`, `DiagramLayout`, `DiagramBoard`, `DiagramWorker` |

**Why a package and not a folder in `feature`:** the worker is an entry of its own. Importing it
from `feature` would load React and every form a second time, inside the worker.

**Why not React Flow:** it makes every card, row and line a page element. With six folders open
the explorer had 1,866 of them, and pointing at one took up to 1.2 seconds. Painted, the same
view moves at 60 frames a second.

- [The board](reference/board.md): how it is painted and moved.
- [The layout](reference/layout.md): where each card goes.

The approach follows [Liam ERD](https://github.com/liam-hq/liam); see `NOTICE`.
