import type { CommentMark } from "../comment/index.js";
import { useMessages } from "../i18n/index.js";
import { IconButton, Spinner, useEffect, useMemo, useRef, useState } from "../import.js";
import { ExplorerDiagram } from "./explorer-diagram.js";
import type { GraphLayouter } from "./explorer-layout.js";
import type { ExplorerView } from "./explorer-model.js";
import { ExplorerStage } from "./explorer-stage.js";
import { GraphLegend } from "./graph-legend.js";
import { PLAIN_BUTTON } from "./role-tone.js";

// A node to bring into view. A new object each time, so asking twice goes there twice.
export interface GraphFocus {
  readonly id: string;
}

export interface GraphCanvasProps {
  readonly view: ExplorerView;
  readonly selected: string | null;
  readonly impact: boolean;
  readonly onSelect: (id: string | null) => void;
  readonly onToggle: (folder: string) => void;
  readonly onCloseAll: (() => void) | null;
  readonly focus: GraphFocus | null;
  readonly marks?: ReadonlyMap<string, CommentMark> | undefined;
  // The worker that paints, from the app, which is who can bundle one.
  readonly painter: () => Worker;
  readonly layout?: GraphLayouter | undefined;
  // Where this project's places are kept in the browser.
  readonly storageKey: string;
  readonly full: boolean;
  readonly onFull: (full: boolean) => void;
}

const BAR =
  "absolute flex items-center gap-0.5 rounded-lg border border-border bg-surface p-1 shadow-md";

// The map: one canvas with its controls floating in the corners. Everything drawn on it is
// also in the search and the side panel, as text.
export function GraphCanvas({
  view,
  selected,
  impact,
  onSelect,
  onToggle,
  onCloseAll,
  focus,
  marks,
  painter,
  layout,
  storageKey,
  full,
  onFull,
}: GraphCanvasProps) {
  const { t } = useMessages("graph");
  const canvas = useRef<HTMLCanvasElement>(null);
  const map = useRef<HTMLCanvasElement>(null);
  const stage = useRef<ExplorerStage | null>(null);
  const [zoom, setZoom] = useState(100);
  const [arranging, setArranging] = useState(0);
  const model = useMemo(
    () =>
      ExplorerDiagram.model(view, marks, {
        folder: (node) =>
          t(node.files === 1 ? "graph.folder.counts.one" : "graph.folder.counts", {
            files: node.files,
            in: node.in,
            out: node.out,
          }),
        root: t("graph.folder.root"),
        file: (node) => t("graph.file.counts", { in: node.in, out: node.out }),
      }),
    [view, marks, t],
  );
  const emphasis = useMemo(
    () => ExplorerDiagram.emphasis(model, view, selected, impact),
    [model, view, selected, impact],
  );

  // The board outlives every render; what it calls back is always the newest.
  const latest = useRef({ selected, onSelect, onToggle });
  latest.current = { selected, onSelect, onToggle };
  useEffect(() => {
    if (!canvas.current || !map.current) return;
    const made = new ExplorerStage(canvas.current, map.current, painter(), layout, {
      pick: (id) => latest.current.onSelect(id === latest.current.selected ? null : id),
      open: (folder) => latest.current.onToggle(folder),
      zoomed: (scale) => setZoom(Math.round(scale * 100)),
      arranging: setArranging,
    });
    stage.current = made;
    return () => {
      made.destroy();
      stage.current = null;
    };
  }, [painter, layout]);

  useEffect(
    () => stage.current?.render({ model, emphasis, key: storageKey }),
    [model, emphasis, storageKey],
  );
  useEffect(() => {
    if (focus) stage.current?.focus(focus.id);
  }, [focus]);

  return (
    <section
      aria-label={t("graph.canvas")}
      className="ui-graph-canvas relative h-full min-h-0 overflow-hidden bg-bg"
    >
      <canvas
        ref={canvas}
        tabIndex={0}
        role="img"
        aria-label={t("graph.canvas.help", { count: model.cards.length })}
        className="block size-full cursor-grab touch-none select-none outline-none focus-visible:shadow-[inset_0_0_0_2px_var(--ring)]"
        onKeyDown={(event) => {
          if (event.key !== "Enter" || selected === null) return;
          if (model.cards.some((card) => card.id === selected)) onToggle(selected);
        }}
      />
      <div className={`${BAR} top-3 right-3`}>
        {onCloseAll ? (
          <IconButton
            size="sm"
            side="bottom"
            icon="collapse"
            label={t("graph.tool.closeAll")}
            onClick={onCloseAll}
          />
        ) : null}
        <IconButton
          size="sm"
          side="bottom"
          icon="arrange"
          label={t("graph.tool.arrange")}
          onClick={() => stage.current?.arrange()}
        />
        <GraphLegend />
        <IconButton
          size="sm"
          side="bottom"
          icon={full ? "shrink" : "expand"}
          label={full ? t("graph.tool.leaveFull") : t("graph.tool.full")}
          onClick={() => onFull(!full)}
        />
      </div>
      <div className={`${BAR} bottom-3 left-3`}>
        <IconButton
          size="sm"
          icon="minus"
          label={t("graph.tool.zoomOut")}
          onClick={() => stage.current?.zoomBy(1 / 1.4)}
        />
        <button
          type="button"
          aria-label={t("graph.tool.actualSize", { zoom })}
          onClick={() => stage.current?.zoomBy(100 / zoom)}
          className={`${PLAIN_BUTTON} h-8 min-w-12 rounded-md text-center text-fg-muted text-xs tabular-nums hover:bg-muted hover:text-fg pointer-coarse:h-11`}
        >
          {zoom}%
        </button>
        <IconButton
          size="sm"
          icon="plus"
          label={t("graph.tool.zoomIn")}
          onClick={() => stage.current?.zoomBy(1.4)}
        />
        <IconButton
          size="sm"
          icon="fit"
          label={t("graph.tool.fit")}
          onClick={() => stage.current?.fit()}
        />
      </div>
      <div aria-hidden="true">
        <canvas
          ref={map}
          className="absolute right-3 bottom-3 hidden h-28 w-44 cursor-pointer touch-none rounded-lg border border-border bg-surface shadow-md transition-[opacity,visibility] duration-(--duration-base) data-whole:invisible data-whole:opacity-0 sm:block"
        />
      </div>
      {arranging > 0 ? (
        <p
          role="status"
          className="ui-late pointer-events-none absolute inset-0 m-0 flex items-center justify-center gap-3 text-fg-muted text-sm"
        >
          <Spinner />
          {t("graph.arranging", { count: arranging })}
        </p>
      ) : null}
    </section>
  );
}
