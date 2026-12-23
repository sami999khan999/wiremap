import type { CommentMark } from "../comment/index.js";
import { useMessages } from "../i18n/index.js";
import {
  type CommentTarget,
  type GraphDocument,
  type ReactNode,
  ResizablePanels,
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
import { PartialBanner } from "./partial-banner.js";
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

  return (
    <div
      className={
        full
          ? "fixed inset-0 z-40 flex flex-col bg-bg"
          : "flex min-h-[520px] flex-1 flex-col border-border border-t"
      }
    >
      <PartialBanner document={document} />
      <ResizablePanels
        className="min-h-0 flex-1"
        storageKey="wiremap.explorer"
        start={<RoleSidebar document={document} view={view} state={state} onState={onState} />}
        end={
          <Tabs
            label={t("graph.title")}
            value={renderAsk ? tab : "overview"}
            onValueChange={setTab}
            items={[
              {
                value: "overview",
                label: state.selected ? t("graph.tab.detail") : t("graph.tab.overview"),
              },
              ...(renderAsk ? [{ value: "ask", label: t("graph.tab.ask") }] : []),
            ]}
          >
            {(value) =>
              value === "ask" && renderAsk ? (
                renderAsk(state.selected, select)
              ) : state.selected ? (
                <div className="h-full overflow-y-auto">
                  <NodeDetail
                    document={document}
                    path={state.selected}
                    impact={state.impact}
                    onImpact={(impact) => onState({ impact })}
                    onSelect={select}
                    onClose={() => select(null)}
                    thread={comments?.thread({
                      kind: files.has(state.selected) ? "file" : "folder",
                      key: state.selected,
                    })}
                  />
                </div>
              ) : (
                <div className="h-full overflow-y-auto">
                  <OverviewPanel
                    document={document}
                    onSelect={select}
                    notes={comments?.notes(select)}
                  />
                </div>
              )
            }
          </Tabs>
        }
      >
        <div className="flex h-full min-w-0 flex-col">
          <div className="flex flex-wrap items-center gap-2 border-border border-b bg-surface px-3 py-2">
            <GraphSearch document={document} onSelect={select} />
            {toolbar}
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
        </div>
      </ResizablePanels>
    </div>
  );
}
