import { elkLayout, graphPainter } from "./graph-layout.js";
import {
  Button,
  type ClientNamespace,
  ContentSource,
  createRoot,
  type ExplorerState,
  ExplorerUrl,
  type GraphDocument,
  GraphExplorer,
  HintLayer,
  ImpactExplorer,
  InsightsOverview,
  Locales,
  MessageProvider,
  MessageStore,
  Page,
  PageScrollbar,
  type ReactNode,
  ScrollArea,
  Segmented,
  StaticContentSource,
  StrictMode,
  ToastProvider,
  useCallback,
  useState,
} from "./import.js";

const NAMESPACES = ["graph"] as const satisfies readonly ClientNamespace[];
// The file the picture before it shows, so opening the map changes nothing but that it moves.
const START = "lib/cart.ts";

function LiveMap({
  graph,
  onClose,
}: {
  readonly graph: GraphDocument;
  readonly onClose: () => void;
}) {
  const [tab, setTab] = useState("map");
  const [state, setState] = useState<ExplorerState>(() => ({
    ...ExplorerUrl.toState(ExplorerUrl.select(START)),
    impact: true,
  }));
  const [impact, setImpact] = useState<string | null>(null);
  const change = useCallback(
    (next: Partial<ExplorerState>) => setState((before) => ({ ...before, ...next })),
    [],
  );
  const link = (path: string, content: ReactNode) => (
    <button
      type="button"
      onClick={() => {
        setState(ExplorerUrl.toState(ExplorerUrl.select(path)));
        setTab("map");
      }}
      className="flex min-w-0 flex-1 cursor-pointer border-0 bg-transparent p-0 text-left text-fg hover:text-primary hover:underline"
    >
      {content}
    </button>
  );

  return (
    <>
      <div className="flex items-center gap-3 border-0 border-border border-b border-solid bg-surface px-3 py-2">
        <span className="min-w-0 flex-1 truncate font-semibold text-base">shop</span>
        <Segmented
          label="View"
          value={tab}
          onValueChange={setTab}
          options={[
            { value: "map", label: "Map" },
            { value: "insights", label: "Insights" },
          ]}
        />
        <Button variant="secondary" onClick={onClose}>
          Close
        </Button>
      </div>
      <div className="flex min-h-0 flex-1 flex-col">
        {tab === "map" ? (
          <GraphExplorer
            document={graph}
            state={state}
            onState={change}
            painter={graphPainter}
            layout={elkLayout}
            storageKey="wiremap.demo.shop"
          />
        ) : (
          <ScrollArea className="min-h-0 flex-1">
            <Page>
              <ImpactExplorer document={graph} path={impact} onPath={setImpact} renderPath={link} />
              <InsightsOverview document={graph} renderPath={link} />
            </Page>
          </ScrollArea>
        )}
      </div>
    </>
  );
}

// Draws the app's own map in `frame`, from a reading of the sample shop. Answers how to end it.
export async function openLiveMap(frame: HTMLElement, onClose: () => void): Promise<() => void> {
  const messages = new MessageStore(new StaticContentSource(), MessageStore.empty(Locales.DEFAULT));
  const [response] = await Promise.all([
    fetch("/demo/graph.json"),
    messages.ensure([...ContentSource.SHELL, ...NAMESPACES]),
  ]);
  if (!response.ok) throw new Error(`The map's data answered ${response.status}`);
  const graph = (await response.json()) as GraphDocument;
  const root = createRoot(frame);
  root.render(
    <StrictMode>
      <MessageProvider messages={messages}>
        <PageScrollbar>
          <ToastProvider label="Notices" closeLabel="Close">
            <LiveMap graph={graph} onClose={onClose} />
          </ToastProvider>
          <HintLayer />
        </PageScrollbar>
      </MessageProvider>
    </StrictMode>,
  );
  return () => root.unmount();
}
