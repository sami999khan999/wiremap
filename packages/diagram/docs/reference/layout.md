---
title: The layout
description: How DiagramLayout places cards, and how opening one moves the others aside.
---

# The layout

`DiagramLayout.arrange(model)` places hundreds of cards in milliseconds:
1. The best connected card goes first. Each card after it takes the free spot nearest the cards it
   is tied to, in columns.
2. From 40 tied cards on, cards of one `group` and cards that are tied to each other make areas of
   at most 24. The areas are packed around the ones most of the map depends on.
3. Cards tied to nothing go underneath.

**Layers or not:** ELK's layered layout shows which way the lines point, so a caller may offer one.
`DiagramLayout.better` takes it unless it is a strip that is much harder to read whole. Over
`DiagramLayout.LAYERED` ties a caller does not ask for one: ELK took over half a minute there.

**Opening a card** never arranges the map again. `settle` moves what is under the card down, and
closing it brings them back, because the resting places are kept apart from the drawn ones.

**New cards** on a map somebody has arranged: `placeNew` puts each in the free spot nearest to where
it came from. Only when most cards are new (`crowded`) is the map arranged again.
