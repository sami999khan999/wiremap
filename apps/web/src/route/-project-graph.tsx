import { Link } from "@tanstack/react-router";
import {
  Button,
  buttonClassName,
  EmptyState,
  ExplorerUrl,
  type GraphDocument,
  type GraphLinkDto,
  type ProjectDto,
  type ReactNode,
  type ScanDto,
  ScanQueries,
  Skeleton,
  useApiClient,
  useAppQuery,
  useErrorMessage,
  useMessages,
  useWaiting,
} from "~/import.js";

// One scan's graph for a project page that is not the explorer: the signed link, then the
// file. `scanId` null is the latest that succeeded.
export function useProjectGraph(projectId: ProjectDto["id"], scanId: ScanDto["id"] | null) {
  const client = useApiClient();
  const describe = useErrorMessage();
  const link = useAppQuery(ScanQueries.graph(client, projectId, scanId));
  // Annotated: the procedure types cross two packages, and a break degrades to `any`.
  const data: GraphLinkDto | undefined = link.data;
  const document = useAppQuery({
    ...ScanQueries.document(data ?? { scanId: "" as ScanDto["id"], url: "" }),
    enabled: data !== undefined,
  });
  const graph: GraphDocument | undefined = document.data;
  // A project without a scan answers "not found"; anything else is a failure worth a retry.
  const failure = link.error ?? document.error;
  const missing = describe(link.error)?.envelope.code === "NOT_FOUND";
  return {
    pending: link.isPending || (data !== undefined && document.isPending),
    graph,
    missing,
    unsupported: document.error?.message === "graph-version",
    failed: failure !== null && !missing && document.error?.message !== "graph-version",
    // A new link, because the one that failed may have run out.
    retry: () => void link.refetch().then(() => document.refetch()),
  };
}

export interface GraphGateProps extends Omit<ReturnType<typeof useProjectGraph>, "graph"> {
  readonly slug: string;
  readonly children: ReactNode;
  // What stands in for the page while the graph is on its way.
  readonly skeleton?: ReactNode;
}

// Every state but the loaded one, the same on each page that needs a graph.
export function GraphGate({
  slug,
  pending,
  missing,
  unsupported,
  failed,
  retry,
  children,
  skeleton,
}: GraphGateProps) {
  const { t } = useMessages("graph");
  const { t: common } = useMessages("common");
  const scan = useMessages("scan");
  const waiting = useWaiting(pending);
  const seeScans = (
    <Link
      to="/p/$project/scans"
      params={{ project: slug }}
      className={buttonClassName(missing ? "primary" : "secondary", "no-underline")}
    >
      {t("graph.seeScans")}
    </Link>
  );

  if (waiting) return <>{skeleton ?? <GraphSkeleton />}</>;
  if (missing)
    return (
      <EmptyState
        icon="graph"
        title={scan.t("scan.empty")}
        description={scan.t("scan.empty.description")}
        action={seeScans}
      />
    );
  if (unsupported)
    return (
      <EmptyState
        icon="graph"
        title={t("graph.unsupported")}
        description={t("graph.unsupported.description")}
        action={seeScans}
      />
    );
  if (failed)
    return (
      <EmptyState
        icon="alert"
        title={t("graph.failed")}
        description={t("graph.failed.description")}
        action={
          <Button variant="secondary" onClick={retry}>
            {common("action.retry")}
          </Button>
        }
      />
    );
  return <>{children}</>;
}

// Panels where the panels will be.
export function GraphSkeleton() {
  const { t } = useMessages("graph");
  return (
    <div role="status" aria-label={t("graph.loading")} className="ui-late flex flex-col gap-4">
      {[5, 3, 4].map((rows) => (
        <div
          key={rows}
          className="flex flex-col gap-4 rounded-lg border border-border bg-surface p-6"
        >
          <Skeleton className="h-5 w-48" />
          {Array.from({ length: rows }, (_, row) => (
            <Skeleton key={row} className={row % 2 === 0 ? "w-2/3" : "w-1/2"} />
          ))}
        </div>
      ))}
    </div>
  );
}

// A path as a link into the explorer, selecting it with its folder open.
export const pathLink =
  (slug: string) =>
  (path: string, content: ReactNode): ReactNode => (
    <Link
      to="/p/$project"
      params={{ project: slug }}
      search={ExplorerUrl.select(path)}
      className="flex min-w-0 flex-1 text-fg no-underline hover:text-primary hover:underline"
    >
      {content}
    </Link>
  );
