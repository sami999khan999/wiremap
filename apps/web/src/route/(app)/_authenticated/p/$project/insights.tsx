import { createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  ImpactExplorer,
  InsightsOverview,
  Page,
  type ProjectDto,
  useMessages,
  z,
} from "~/import.js";
import { useProject } from "~/route/-project-context.js";
import { GraphGate, pathLink, useProjectGraph } from "~/route/-project-graph.js";

// The file being looked at under "Change impact", in the URL so it can be sent.
const Search = z.object({ file: z.string().optional().catch(undefined) });

export const Route = createFileRoute("/(app)/_authenticated/p/$project/insights")({
  validateSearch: Search,
  component: ProjectInsights,
});

function Insights({ project }: { readonly project: ProjectDto }) {
  const { t } = useMessages("graph");
  const { file } = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const { graph, ...gate } = useProjectGraph(project.id, null);
  const link = pathLink(project.slug);
  return (
    <GraphGate slug={project.slug} {...gate}>
      {graph ? (
        <div className="flex flex-col gap-4">
          <p className="m-0 text-sm text-fg-muted">{t("insight.intro")}</p>
          <ImpactExplorer
            document={graph}
            path={file ?? null}
            onPath={(path) => void navigate({ search: path ? { file: path } : {}, replace: true })}
            renderPath={link}
          />
          <InsightsOverview document={graph} renderPath={link} />
        </div>
      ) : null}
    </GraphGate>
  );
}

function ProjectInsights() {
  const project = useProject();
  return (
    <Page>
      <Insights project={project} />
    </Page>
  );
}
