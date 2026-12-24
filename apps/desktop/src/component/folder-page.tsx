import { type Folder, FolderClient } from "../folder/index.js";
import { elkLayout, graphPainter } from "../graph/index.js";
import {
  Button,
  CutText,
  EmptyState,
  type ExplorerState,
  ExplorerUrl,
  type GraphDocument,
  GraphExplorer,
  IconButton,
  ImpactExplorer,
  InsightsOverview,
  Page,
  type ReactNode,
  ScrollArea,
  Segmented,
  Spinner,
  useCallback,
  useEffect,
  useMessages,
  useState,
} from "../import.js";

export interface FolderPageProps {
  readonly folder: Folder;
  readonly onClose: () => void;
}

// One folder: its map, and what the reading found. It is read when it opens and when asked.
export function FolderPage({ folder, onClose }: FolderPageProps) {
  const { t } = useMessages("desktop");
  const [graph, setGraph] = useState<GraphDocument | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [reading, setReading] = useState(true);
  const [turn, setTurn] = useState(0);
  const [tab, setTab] = useState("map");
  const [state, setState] = useState<ExplorerState>(() => ExplorerUrl.toState({}));
  const [impact, setImpact] = useState<string | null>(null);

  useEffect(() => {
    // A later turn, or another folder, makes this answer an old one.
    let current = true;
    void turn;
    setReading(true);
    setFailure(null);
    FolderClient.read(folder.path)
      .then(
        (document) => {
          if (current) setGraph(document);
        },
        (error: unknown) => {
          if (current) setFailure(String(error));
        },
      )
      .finally(() => {
        if (current) setReading(false);
      });
    return () => {
      current = false;
    };
  }, [folder.path, turn]);

  const change = useCallback(
    (next: Partial<ExplorerState>) => setState((before) => ({ ...before, ...next })),
    [],
  );
  const again = () => setTurn((before) => before + 1);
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

  const body = () => {
    // The map from before stays in view while it is read again, and when that fails.
    if (!graph)
      return failure ? (
        <Page>
          <EmptyState
            icon="alert"
            title={t("desktop.failed")}
            description={failure}
            action={
              <Button variant="secondary" onClick={again}>
                {t("action.retry")}
              </Button>
            }
          />
        </Page>
      ) : (
        <div
          role="status"
          className="flex flex-1 items-center justify-center gap-3 text-fg-muted text-sm"
        >
          <Spinner />
          {t("desktop.reading", { name: folder.name })}
        </div>
      );
    if (graph.files.length === 0)
      return (
        <Page>
          <EmptyState
            icon="graph"
            title={t("desktop.nothing")}
            description={t("desktop.nothing.description")}
          />
        </Page>
      );
    if (tab === "map")
      return (
        <GraphExplorer
          document={graph}
          state={state}
          onState={change}
          painter={graphPainter}
          layout={elkLayout}
          storageKey={`wiremap.map.${folder.path}`}
        />
      );
    return (
      <ScrollArea className="min-h-0 flex-1">
        <Page>
          <ImpactExplorer document={graph} path={impact} onPath={setImpact} renderPath={link} />
          <InsightsOverview document={graph} renderPath={link} />
        </Page>
      </ScrollArea>
    );
  };

  return (
    <>
      <header className="flex items-center gap-3 border-border border-b bg-surface px-3 py-2">
        <IconButton icon="chevron-left" label={t("desktop.back")} onClick={onClose} />
        <div className="flex min-w-0 flex-1 flex-col">
          <h1 className="m-0 truncate font-semibold text-base">{folder.name}</h1>
          <CutText className="text-fg-muted text-xs">{folder.path}</CutText>
        </div>
        {graph && failure ? (
          <span role="alert" className="min-w-0 max-w-[40%] text-danger text-sm">
            <CutText>{failure}</CutText>
          </span>
        ) : null}
        <Segmented
          label={t("desktop.view")}
          value={tab}
          onValueChange={setTab}
          options={[
            { value: "map", label: t("desktop.map") },
            { value: "insights", label: t("desktop.insights") },
          ]}
        />
        <Button variant="secondary" disabled={reading} onClick={again}>
          {reading ? t("desktop.readingShort") : t("desktop.again")}
        </Button>
      </header>
      <div className="flex min-h-0 flex-1 flex-col">{body()}</div>
    </>
  );
}
