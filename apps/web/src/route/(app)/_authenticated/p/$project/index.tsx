import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  AskPanel,
  AskQueries,
  type ClientNamespace,
  type CommentDto,
  CommentQueries,
  CommentText,
  CommentThread,
  type ExplorerState,
  ExplorerUrl,
  GraphExplorer,
  type MemberDto,
  MemberQueries,
  NoteList,
  type ProjectDto,
  type ScanDto,
  ScanQueries,
  Select,
  Skeleton,
  Spinner,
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
import { useProject } from "~/route/-project-context.js";
import { GraphGate, useProjectGraph } from "~/route/-project-graph.js";

const MESSAGES = ["ask"] as const satisfies readonly ClientNamespace[];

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
  const { graph, ...gate } = useProjectGraph(project.id, scanId);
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

  return (
    <GraphGate slug={project.slug} {...gate} skeleton={<ExplorerSkeleton />}>
      {graph ? (
        <GraphExplorer
          document={graph}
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
                    document={graph}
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
                <div className="hidden w-52 md:block">
                  <Select
                    label={t("graph.scan")}
                    value={search.scan ?? ""}
                    onValueChange={(value) =>
                      void navigate({ search: value ? { scan: value } : {} })
                    }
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
      ) : null}
    </GraphGate>
  );
}

// The project's own page: the graph explorer, for as tall as the window is.
function ProjectPage() {
  const project = useProject();
  return <Explorer project={project} />;
}

// The map's frame with nothing in it yet: the same three columns, so nothing moves when it
// comes.
function ExplorerSkeleton() {
  const { t } = useMessages("graph");
  return (
    <div
      role="status"
      aria-label={t("graph.loading")}
      className="ui-late grid min-h-0 flex-1 lg:grid-cols-[15rem_1fr_20rem]"
    >
      <div className="hidden flex-col gap-4 border-border border-r bg-surface p-4 lg:flex">
        {["w-1/2", "w-3/4", "w-2/3", "w-3/4", "w-1/2", "w-2/3"].map((width, row) => (
          <Skeleton key={row} className={width} />
        ))}
      </div>
      <div className="flex flex-col">
        <div className="border-border border-b bg-surface p-3">
          <Skeleton className="h-6 w-64" />
        </div>
        <div className="flex flex-1 items-center justify-center gap-3 text-fg-muted text-sm">
          <Spinner />
          {t("graph.loading")}
        </div>
      </div>
      <div className="hidden flex-col gap-4 border-border border-l bg-surface p-4 lg:flex">
        <Skeleton className="h-8 w-full" />
        {["w-3/4", "w-1/2", "w-2/3", "w-3/4", "w-1/2"].map((width, row) => (
          <Skeleton key={row} className={width} />
        ))}
      </div>
    </div>
  );
}
