import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  buttonClassName,
  CompareView,
  EmptyState,
  Icon,
  Page,
  type ProjectDto,
  type ScanDto,
  ScanQueries,
  Select,
  useApiClient,
  useAppQuery,
  useMessages,
  z,
} from "~/import.js";
import { useProject } from "~/route/-project-context.js";
import { GraphGate, GraphSkeleton, pathLink, useProjectGraph } from "~/route/-project-graph.js";

const Search = z.object({
  a: z.uuid().optional().catch(undefined),
  b: z.uuid().optional().catch(undefined),
});

export const Route = createFileRoute("/(app)/_authenticated/p/$project/compare")({
  validateSearch: Search,
  component: ProjectCompare,
});

function Compare({ project }: { readonly project: ProjectDto }) {
  const { t } = useMessages("graph");
  const scanCopy = useMessages("scan");
  const client = useApiClient();
  const search = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const scans = useAppQuery(ScanQueries.list(client, project.id, { limit: 50, offset: 0 }));
  const succeeded: readonly ScanDto[] = (scans.data?.items ?? []).filter(
    (scan) => scan.state === "succeeded",
  );
  // Defaults: the latest scan against the one before it.
  const after = (search.b as ScanDto["id"] | undefined) ?? succeeded[0]?.id ?? null;
  const before = (search.a as ScanDto["id"] | undefined) ?? succeeded[1]?.id ?? null;
  const left = useProjectGraph(project.id, before);
  const right = useProjectGraph(project.id, after);
  const options = succeeded.map((scan) => ({
    value: scan.id,
    label: `${scan.branch ?? scanCopy.t(`scan.trigger.${scan.trigger}`)} · ${scan.commitSha?.slice(0, 7) ?? scan.queuedAt.toISOString().slice(0, 16).replace("T", " ")}`,
  }));

  if (scans.isPending) return <GraphSkeleton />;
  if (succeeded.length < 2) {
    return (
      <EmptyState
        icon="branch"
        title={t("compare.pick")}
        description={t("compare.pick.description")}
        action={
          <Link
            to="/p/$project/scans"
            params={{ project: project.slug }}
            className={buttonClassName("secondary", "no-underline")}
          >
            {t("graph.seeScans")}
          </Link>
        }
      />
    );
  }
  return (
    <div className="flex flex-col gap-4">
      <p className="m-0 text-sm text-fg-muted">{t("compare.intro")}</p>
      <div className="grid items-end gap-3 sm:grid-cols-[1fr_auto_1fr]">
        <Select
          label={t("compare.before")}
          value={before}
          onValueChange={(value) => void navigate({ search: { ...search, a: value } })}
          options={options}
        />
        <Icon name="chevron-right" size={16} className="mb-3 hidden text-fg-muted sm:block" />
        <Select
          label={t("compare.after")}
          value={after}
          onValueChange={(value) => void navigate({ search: { ...search, b: value } })}
          options={options}
        />
      </div>
      <GraphGate
        slug={project.slug}
        pending={left.pending || right.pending}
        missing={left.missing || right.missing}
        failed={left.failed || right.failed}
        unsupported={left.unsupported || right.unsupported}
        retry={() => {
          left.retry();
          right.retry();
        }}
      >
        {left.graph && right.graph ? (
          <CompareView
            before={left.graph}
            after={right.graph}
            renderPath={pathLink(project.slug)}
          />
        ) : null}
      </GraphGate>
    </div>
  );
}

function ProjectCompare() {
  const project = useProject();
  return (
    <Page>
      <Compare project={project} />
    </Page>
  );
}
