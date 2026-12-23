---
title: Motion and feedback
description: How wiremap answers a press, waits, takes things back and shows what is cut off, and the parts that do it.
---

# Motion and feedback

The small habits every page shares. They live here so a page gets them by using a component, and
none has to remember them.

| Part | For |
|---|---|
| `Button` with `pending` | A press that is being carried out |
| `ToastProvider`, `useToasts` | News of what a press did, with Undo |
| `Skeleton`, `SkeletonLines`, `DataTable.Skeleton`, `useWaiting`, `useLastCount` | The room a list will take |
| `CutText`, `HintLayer`, `data-hint` | Text longer than its place |
| `Fold` | A part of the page that opens in place |
| `Sheet` | The details of one thing, from the side or the bottom of a phone |
| `Segmented`, `useMarker` | One of two to five choices, all in view |
| `DateField` | A day |
| `When` | A moment, as "5 minutes ago" |
| `PageHeader` | A page's title, its one line and its actions |

## Motion

`style/motion.css` is the one place that says how things move. Everything that opens also closes
with motion, and closing is faster. It is written as transitions, so a panel can turn back halfway.
Under `prefers-reduced-motion` only the fades are left.

| Class | On |
|---|---|
| `ui-pop` | Menus, popovers, selects, tooltips |
| `ui-fade` | A backdrop |
| `ui-fold` | A part that opens in height |
| `ui-marker` | The part that slides to the chosen tab |
| `ui-late` | What only a long wait should show |

## Waiting

A skeleton is drawn from the first frame with the class `ui-late`: it takes its room at once and
shows itself after 400 ms, so a quick answer never blinks one. `useWaiting(pending)` keeps one that
did show up for at least 300 ms. `useLastCount` remembers how many rows a list had, so its skeleton
is as tall as the list will be.

A button keeps its width and its words while `pending`, shows a spinner and takes no second press.

## Taking things back

`useToasts().show({ title, action })` is for a change that can be undone: do it, then offer the way
back. A change that cannot be undone asks first, with `AlertDialog`. Without a `ToastProvider` a
notice goes nowhere, so a part that shows one can still be drawn on its own.

## Cut-off text

`CutText` fades a line out where its room ends. One `HintLayer` per page shows the whole of it on
hover and on keyboard focus, and only while it is really cut. `full` is for a line that stands for
more than it says: a file's name for its path. `data-hint` puts the same tooltip on any element, in
place of the browser's own `title`.

## `DateField` takes its words

This package has no copy, so the seven labels are props. `DayField` in `@loadbearing/feature` fills
them in from the message catalog. A day is `2026-12-24` in and out, counted in UTC, so no time zone
moves it. The calendar always has six weeks and starts on the locale's first day.

## Fonts

Inter and JetBrains Mono ship with the package, as `@fontsource-variable/inter` and
`@fontsource-variable/jetbrains-mono`, imported by `style/index.css`. Nothing is fetched from
another site. The diagram measures and paints in a worker, which has a font set of its own, so the
app's worker file loads the same two before it paints.
