---
title: The board
description: How DiagramBoard paints a map from a worker and keeps moving it at 60 frames a second.
---

# The board

`DiagramBoard` takes two canvases, a worker and four hooks. The model says what is drawn, the
places say where, and the emphasis says how strongly.

## Tiles

The worker paints the map in tiles of 512 pixels. The page only copies finished tiles to the
screen, so moving the map costs the same for ten cards and for a thousand.
- A tile is painted for one zoom. Until the tile for a new zoom arrives, the old one is stretched.
- Tiles just outside the screen are painted ahead, once nothing else is waiting.
- A change of emphasis or of places makes every tile old. Old tiles stay up until new ones replace
  them, so nothing blinks.

Pointing at a card does not repaint tiles. The page draws the few lit lines and outlines on top.
A dragged card is drawn by the page too, and lands in the tiles when it is let go.

## What a card shows at each zoom

| Zoom | A card |
| --- | --- |
| over 0.76 | all of its text |
| 0.76 to 0.6 | small text gives way to bars, and the name grows and moves to the middle |
| 0.6 to 0.1 | its name, its rows as bars |
| under 0.1 | a bar where the name is |

Text that does not fit fades out. It is never cut with dots.

## Colours

`DiagramPalette` reads the twelve tokens off the canvas and hands their values to the worker, which
has no stylesheet. It reads them again when the theme changes.

## Keys

With focus on the canvas:

| Key | Does |
| --- | --- |
| arrows | move the map |
| `+` and `-` | zoom |
| `0` | show everything |
| `Escape` | clear the selection |

A canvas is a picture to a screen reader. Its caller keeps everything on it reachable as text:
the explorer does so in its search and its side panel.
