import type { CommentMark } from "../comment/index.js";
import { useMessages } from "../i18n/index.js";
import {
  Button,
  type CommentTarget,
  CutText,
  type GraphDocument,
  Icon,
  type ReactNode,
  ResizablePanels,
  ScrollArea,
  Sheet,
  Tabs,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "../import.js";
import type { GraphLayouter } from "./explorer-layout.js";
import { ExplorerModel, type ExplorerState } from "./explorer-model.js";
import { ExplorerPlaces } from "./explorer-places.js";
import { GraphCanvas, type GraphFocus } from "./graph-canvas.js";
import { GraphSearch } from "./graph-search.js";
import { NodeDetail } from "./node-detail.js";
import { OverviewPanel } from "./overview-panel.js";
import { PartialNote } from "./partial-note.js";
import { RoleSidebar } from "./role-sidebar.js";

export interface GraphExplorerProps {
  readonly document: GraphDocument;
  readonly state: ExplorerState;
  // Partial changes; the route merges them into the URL, so every view is a link.
  readonly onState: (change: Partial<ExplorerState>) => void;
  // The worker that paints the map, and ELK in one of its own, both from the app. Without ELK
  // the folders are spread by how they are tied.
  readonly painter: () => Worker;
  readonly layout?: GraphLayouter;
  // What this browser remembers the map under: where folders were put, and which were open.
  readonly storageKey: string;
  // The scan picker and saved views, above the canvas.
  readonly toolbar?: ReactNode;
  // The Ask tab, when Ask is on for the organization; absent, the tab is not shown at all.
  readonly renderAsk?: (selected: string | null, select: (path: string) => void) => ReactNode;
  // Comments, when the route has them: counts and pins on the canvas, a thread under a
  // node's detail, and the notes in the overview.
  readonly comments?: {
    readonly marks: ReadonlyMap<string, CommentMark>;
    readonly thread: (target: CommentTarget) => ReactNode;
    readonly notes: (select: (path: string) => void) => ReactNode;
  };
}

// Roles on the left, the canvas in the middle, the overview or a node's detail on the
// right. The whole of it fills the viewport under the shell.
export function GraphExplorer({
  document,
  state,
  onState,
  painter,
  layout,
  storageKey,
  toolbar,
  renderAsk,
  comments,
}: GraphExplorerProps) {
  const { t } = useMessages("graph");
  const { depth, expanded, role, folder, repository, selected, impact } = state;
  // The folders open, as one value: the set is a new object on every navigation.
  const open = [...expanded].sort().join("\n");
  const reaching = impact ? selected : null;
  const view = useMemo(
    () =>
      ExplorerModel.build(document, {
        depth,
        expanded: new Set(open === "" ? [] : open.split("\n")),
        role,
        folder,
        repository,
        selected: reaching,
        impact: reaching !== null,
      }),
    [document, depth, open, role, folder, repository, reaching],
  );
  const files = useMemo(() => new Set(document.files.map((file) => file.path)), [document]);
  // A selection arriving in the URL is brought into view on first paint, like a click.
  const [focus, setFocus] = useState<GraphFocus | null>(selected ? { id: selected } : null);
  const [tab, setTab] = useState("overview");
  const [full, setFull] = useState(false);
  const [sheet, setSheet] = useState<"filters" | "panel" | null>(null);

  // Once: a bare link goes on where this viewer left the map, and a link to a file opens the
  // folders around it.
  const [started, setStarted] = useState(false);
  useEffect(() => {
    if (started) return;
    setStarted(true);
    if (selected && files.has(selected)) {
      const opening = ExplorerModel.opening(document, state, selected);
      if (opening.size > expanded.size) onState({ expanded: opening });
    } else if (ExplorerModel.untouched(state)) {
      const left = ExplorerPlaces.readOpen(storageKey);
      if (left) onState(left);
    }
  }, [started, document, files, state, selected, expanded, storageKey, onState]);
  useEffect(() => {
    if (started) ExplorerPlaces.writeOpen(storageKey, { depth, open: open.split("\n") });
  }, [started, storageKey, depth, open]);

  useEffect(() => {
    if (!full) return;
    const leave = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !event.defaultPrevented) setFull(false);
    };
    window.addEventListener("keydown", leave);
    return () => window.removeEventListener("keydown", leave);
  }, [full]);

  // From the map: what is clicked is already in view, so the map stays where it is.
  const pick = useCallback(
    (path: string | null) => onState({ selected: path, impact: false }),
    [onState],
  );
  // From a list: the folders around the file open first, and the map goes there.
  const select = useCallback(
    (path: string | null) => {
      if (path === null) {
        onState({ selected: null, impact: false });
        return;
      }
      onState({
        selected: path,
        impact: state.selected === path ? state.impact : false,
        ...(files.has(path) ? { expanded: ExplorerModel.opening(document, state, path) } : {}),
      });
      setFocus({ id: path });
    },
    [document, files, state, onState],
  );

  const toggle = useCallback(
    (id: string) => {
      const next = new Set(state.expanded);
      if (!next.delete(id)) next.add(id);
      onState({ expanded: next, selected: id, impact: false });
    },
    [state.expanded, onState],
  );

  const filters = <RoleSidebar document={document} view={view} state={state} onState={onState} />;
  const panel = (onPicked: () => void) => {
    const go = (path: string | null) => {
      select(path);
      onPicked();
    };
    const facts = selected ? (
      <NodeDetail
        document={document}
        view={view}
        path={selected}
        impact={impact}
        onImpact={(next) => onState({ impact: next })}
        onSelect={go}
        onToggle={(id) => {
          toggle(id);
          setFocus({ id });
          onPicked();
        }}
        onClose={() => go(null)}
        thread={comments?.thread({
          kind: files.has(selected) ? "file" : "folder",
          key: selected,
        })}
      />
    ) : (
      <OverviewPanel document={document} onSelect={go} notes={comments?.notes(go)} />
    );
    if (!renderAsk) return <ScrollArea className="h-full bg-surface">{facts}</ScrollArea>;
    return (
      <Tabs
        className="h-full bg-surface [&>.ui-tabset__list]:m-3 [&>.ui-tabset__list]:mb-0"
        label={t("graph.title")}
        value={tab}
        onValueChange={setTab}
        items={[
          {
            value: "overview",
            label: selected ? t("graph.tab.detail") : t("graph.tab.overview"),
          },
          { value: "ask", label: t("graph.tab.ask") },
        ]}
      >
        {(value) =>
          value === "ask" ? (
            renderAsk(selected, go)
          ) : (
            <ScrollArea className="h-full">{facts}</ScrollArea>
          )
        }
      </Tabs>
    );
  };

  return (
    <div
      className={
        full ? "fixed inset-0 z-40 flex flex-col bg-bg" : "flex min-h-[420px] flex-1 flex-col"
      }
    >
      <ResizablePanels
        className="min-h-0 flex-1"
        storageKey="wiremap.explorer"
        narrow="center"
        start={filters}
        end={panel(() => undefined)}
      >
        <div className="flex h-full min-w-0 flex-col">
          <div className="@container flex items-center gap-2 border-border border-b bg-surface px-3 py-2">
            <GraphSearch document={document} onSelect={select} />
            {toolbar}
            <div className="ml-auto">
              <PartialNote document={document} />
            </div>
          </div>
          <div className="min-h-0 flex-1">
            <GraphCanvas
              view={view}
              selected={selected}
              impact={impact}
              onSelect={pick}
              onToggle={toggle}
              onCloseAll={expanded.size > 0 ? () => onState({ expanded: new Set() }) : null}
              focus={focus}
              marks={comments?.marks}
              painter={painter}
              layout={layout}
              storageKey={[storageKey, depth, folder ?? "", repository ?? ""].join(":")}
              full={full}
              onFull={setFull}
            />
          </div>
          {
            // A phone has room for the map alone: what stands beside it elsewhere opens over it.
          }
          <div className="flex items-center gap-2 border-border border-t bg-surface p-2 lg:hidden">
            <Button variant="secondary" onClick={() => setSheet("filters")}>
              <Icon name="filter" size={16} />
              {t("graph.filters")}
            </Button>
            <Button
              variant="secondary"
              className="min-w-0 flex-1 justify-between"
              onClick={() => setSheet("panel")}
            >
              <CutText>
                {selected ? (selected.split("/").pop() ?? selected) : t("graph.tab.overview")}
              </CutText>
              <Icon name="chevron-up" size={16} className="shrink-0" />
            </Button>
          </div>
        </div>
      </ResizablePanels>
      <Sheet
        open={sheet === "filters"}
        onOpenChange={(open) => setSheet(open ? "filters" : null)}
        title={t("graph.filters")}
        closeLabel={t("action.close")}
      >
        {filters}
      </Sheet>
      <Sheet
        open={sheet === "panel"}
        onOpenChange={(open) => setSheet(open ? "panel" : null)}
        title={selected ? t("graph.tab.detail") : t("graph.tab.overview")}
        closeLabel={t("action.close")}
      >
        {panel(() => setSheet(null))}
      </Sheet>
    </div>
  );
}
