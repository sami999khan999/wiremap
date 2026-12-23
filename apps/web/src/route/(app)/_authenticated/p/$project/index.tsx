import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  AskPanel,
  AskQueries,
  type ClientNamespace,
  type CommentDto,
  CommentQueries,
  CommentText,
  CommentThread,
  EmptyState,
  type ExplorerState,
  ExplorerUrl,
  GraphExplorer,
  type GraphLinkDto,
  Icon,
  type MemberDto,
  MemberQueries,
  NoteList,
  Page,
  type ProjectDto,
  ProjectQueries,
  type ScanDto,
  ScanQueries,
  Select,
  useApiClient,
  useAppQuery,
  useCapabilities,
  useMemo,
  useMessages,
  useSession,
  ViewsMenu,
  z,
} from "~/import.js";
import { elkLayout, graphPainter } from "~/route/-graph-layout.js";
import { ProjectTabs } from "~/route/-project-tabs.js";

const MESSAGES = ["project", "scan", "graph", "ask"] as const satisfies readonly ClientNamespace[];

// Every piece of the explorer's state is in the URL, so any view is a link to send.
const Search = z.object({
  scan: z.uuid().optional().catch(undefined),
  depth: z.coerce.number().int().min(0).max(4).optional().catch(undefined),
  open: z.string().optional().catch(undefined),
  role: z.string().optional().catch(undefined),
  folder: z.string().optional().catch(undefined),
  repo: z.string().optional().catch(undefined),
  sel: z.string().optional().catch(undefined),
  impact: z.coerce.boolean().optional().catch(undefined),
});

type SearchState = z.infer<typeof Search>;

export const Route = createFileRoute("/(app)/_authenticated/p/$project/")({
  validateSearch: Search,
  staticData: { messages: MESSAGES },
  loader: ({ context }) => context.messages.ensure(MESSAGES),
  component: ProjectPage,
});

// The scan picked rides beside the explorer's own state.
const toSearch = (state: ExplorerState, scan: string | undefined): SearchState => ({
  ...(scan ? { scan } : {}),
  ...ExplorerUrl.toSearch(state),
});

function Explorer({ project }: { readonly project: ProjectDto }) {
  const { t } = useMessages("graph");
  const scanCopy = useMessages("scan");
  const client = useApiClient();
  const search = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const { user } = useSession();
  const state = useMemo(() => ExplorerUrl.toState(search), [search]);
  const scanId = (search.scan as ScanDto["id"] | undefined) ?? null;
  const link = useAppQuery(ScanQueries.graph(client, project.id, scanId));
  const linkData: GraphLinkDto | undefined = link.data;
  const document = useAppQuery({
    ...ScanQueries.document(linkData ?? { scanId: "" as ScanDto["id"], url: "" }),
    enabled: linkData !== undefined,
  });
  const scans = useAppQuery(ScanQueries.list(client, project.id, { limit: 50, offset: 0 }));
  const ask = useAppQuery(AskQueries.available(client));
  const capabilities = useCapabilities();
  const commentList = useAppQuery(CommentQueries.list(client, project.id));
  const comments: readonly CommentDto[] = commentList.data ?? [];
  // The first hundred members, for the `@` picker; the server checks each mention anyway.
  const memberList = useAppQuery(MemberQueries.list(client, { limit: 100, offset: 0 }));
  const members: readonly MemberDto[] = memberList.data?.items ?? [];
  const people = useMemo(
    () =>
      new Map<string, string>([
        ...comments.map((comment) => [comment.authorId, comment.authorName] as const),
        ...members
          .filter((member) => !member.deactivated)
          .map((member) => [member.userId, member.name] as const),
      ]),
    [comments, members],
  );
  const marks = useMemo(() => CommentText.marks(comments), [comments]);
  const succeeded: readonly ScanDto[] = (scans.data?.items ?? []).filter(
    (scan) => scan.state === "succeeded",
  );

  if (link.isPending) return <p className="m-0 px-4 text-sm text-fg-muted">{t("graph.loading")}</p>;
  if (!linkData) {
    return (
      <EmptyState
        icon="graph"
        title={scanCopy.t("scan.empty")}
        description={scanCopy.t("scan.empty.description")}
      />
    );
  }
  if (document.isPending)
    return <p className="m-0 px-4 text-sm text-fg-muted">{t("graph.loading")}</p>;
  if (!document.data) {
    const unsupported = document.error?.message === "graph-version";
    return (
      <EmptyState icon="graph" title={unsupported ? t("graph.unsupported") : t("graph.failed")} />
    );
  }

  return (
    <GraphExplorer
      document={document.data}
      state={state}
      onState={(change) =>
        void navigate({ search: toSearch({ ...state, ...change }, search.scan), replace: true })
      }
      painter={graphPainter}
      layout={elkLayout}
      storageKey={`wiremap.map.${project.id}`}
      comments={{
        marks,
        thread: (target) => (
          <CommentThread
            projectId={project.id}
            target={target}
            comments={comments}
            people={people}
            currentUserId={user?.id ?? null}
            canWrite={capabilities.can("project.comment.write", project.id)}
            canModerate={capabilities.can("project.settings.manage", project.id)}
          />
        ),
        notes: (select) => <NoteList comments={comments} people={people} onSelect={select} />,
      }}
      {...(ask.data?.available
        ? {
            renderAsk: (selected: string | null, select: (path: string) => void) => (
              <AskPanel
                projectId={project.id}
                document={document.data}
                selected={selected}
                onSelect={select}
              />
            ),
          }
        : {})}
      toolbar={
        <>
          <ViewsMenu
            projectId={project.id}
            state={new URLSearchParams(
              Object.entries(toSearch(state, search.scan)).map(([key, value]) => [
                key,
                String(value),
              ]),
            ).toString()}
            currentUserId={user?.id ?? null}
            renderLink={(saved, content, attributes) => (
              <Link
                to="/p/$project"
                params={{ project: project.slug }}
                search={Search.parse(Object.fromEntries(new URLSearchParams(saved)))}
                className={attributes.className}
              >
                {content}
              </Link>
            )}
          />
          {succeeded.length > 1 ? (
            <div className="w-64">
              <Select
                label={t("graph.scan")}
                value={search.scan ?? ""}
                onValueChange={(value) => void navigate({ search: value ? { scan: value } : {} })}
                options={[
                  { value: "", label: t("graph.scan.latest") },
                  ...succeeded.map((scan) => ({
                    value: scan.id,
                    label: `${scan.branch ?? scanCopy.t(`scan.trigger.${scan.trigger}`)} · ${scan.commitSha?.slice(0, 7) ?? scan.queuedAt.toISOString().slice(0, 16)}`,
                  })),
                ]}
              />
            </div>
          ) : null}
        </>
      }
    />
  );
}

// The project's own page: the graph explorer under its name and tabs.
function ProjectPage() {
  const { t } = useMessages("project");
  const { project: slug } = Route.useParams();
  const client = useApiClient();
  const project = useAppQuery({ ...ProjectQueries.detail(client, slug), retry: false });
  // Annotated: the procedure types cross two packages, and a break degrades to `any`.
  const data: ProjectDto | undefined = project.data;
  if (project.isPending) return null;
  if (!data) {
    return (
      <Page>
        <EmptyState icon="folder" title={t("project.notFound")} />
      </Page>
    );
  }

  return (
    <section className="flex min-h-0 flex-1 flex-col">
      <div className="flex flex-col gap-4 px-6 pt-6">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <h1 className="m-0 font-semibold text-2xl tracking-tight">{data.name}</h1>
          <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
            {data.repositories.map((repository) => (
              <li
                key={repository.id}
                className="flex items-center gap-1.5 rounded-md border border-border bg-surface px-2 py-1 font-mono text-fg-muted text-xs"
              >
                <Icon name="github" size={14} />
                {repository.fullName}
              </li>
            ))}
          </ul>
        </div>
        <ProjectTabs slug={slug} projectId={data.id} />
      </div>
      <Explorer project={data} />
    </section>
  );
}
