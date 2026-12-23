import { createFileRoute, Outlet, useRouterState } from "@tanstack/react-router";
import {
  Button,
  type ClientNamespace,
  CutText,
  cn,
  EmptyState,
  Icon,
  Page,
  type ProjectDto,
  ProjectQueries,
  Skeleton,
  useApiClient,
  useAppQuery,
  useErrorMessage,
  useMessages,
  useWaiting,
} from "~/import.js";
import { ProjectProvider } from "~/route/-project-context.js";
import { ProjectTabs } from "~/route/-project-tabs.js";

const MESSAGES = ["project", "scan", "graph"] as const satisfies readonly ClientNamespace[];

export const Route = createFileRoute("/(app)/_authenticated/p/$project")({
  staticData: { messages: MESSAGES },
  loader: async ({ context, params }) => {
    const project = context.queryClient.prefetchQuery(
      ProjectQueries.detail(context.api, params.project),
    );
    // The server sends the page with its name in it. A click on a project does not wait for it:
    // the tabs show at once, and the name joins them.
    await Promise.all([
      context.messages.ensure(MESSAGES),
      import.meta.env.SSR ? project : undefined,
    ]);
  },
  component: ProjectLayout,
});

// As many repositories as the line has room for; the rest are a number.
const SHOWN = 2;

// The project's name and tabs, the same on each of its pages and there before anything else
// is. Only the page under them waits.
function ProjectLayout() {
  const { t } = useMessages("project");
  const { t: common } = useMessages("common");
  const { project: slug } = Route.useParams();
  const client = useApiClient();
  const describe = useErrorMessage();
  const project = useAppQuery({ ...ProjectQueries.detail(client, slug), retry: false });
  // Annotated: the procedure types cross two packages, and a break degrades to `any`.
  const data: ProjectDto | undefined = project.data;
  const waiting = useWaiting(project.isPending);
  // The map takes the window's height; every other page is as long as it is.
  const onMap = useRouterState({
    select: (state) => state.location.pathname.replace(/\/$/, "") === `/p/${slug}`,
  });

  if (!project.isPending && !data) {
    // Asked for and refused, or not reached at all: only one of the two is worth a retry.
    const code = describe(project.error)?.envelope.code;
    const gone = code === "NOT_FOUND" || code === "FORBIDDEN";
    return (
      <Page>
        <EmptyState
          icon="folder"
          title={gone ? t("project.notFound") : t("project.failed")}
          description={gone ? t("project.notFound.description") : t("project.failed.description")}
          action={
            <Button variant="secondary" onClick={() => void project.refetch()}>
              {common("action.retry")}
            </Button>
          }
        />
      </Page>
    );
  }

  return (
    <section
      className={cn(
        "flex min-h-0 flex-1 flex-col",
        onMap && "h-[calc(100dvh-3rem)] flex-none overflow-hidden",
      )}
    >
      <header className="flex shrink-0 flex-wrap items-end gap-x-8 border-border border-b bg-surface px-4 sm:px-6">
        <h1 className="m-0 min-w-0 pt-3 font-semibold text-lg leading-6 tracking-tight max-md:w-full md:pb-3">
          {data && !waiting ? (
            <CutText>{data.name}</CutText>
          ) : (
            <Skeleton className="ui-late my-1 w-32" />
          )}
        </h1>
        <ProjectTabs slug={slug} projectId={data?.id ?? null} />
        <ul className="m-0 ml-auto hidden min-w-0 list-none items-center gap-x-4 p-0 pb-3 xl:flex">
          {data?.repositories.slice(0, SHOWN).map((repository) => (
            <li
              key={repository.id}
              className="flex min-w-0 items-center gap-1.5 text-fg-muted text-sm"
            >
              <Icon name="github" size={14} />
              <CutText>{repository.fullName}</CutText>
            </li>
          ))}
          {data && data.repositories.length > SHOWN ? (
            <li
              className="text-fg-muted text-sm"
              data-hint={data.repositories
                .slice(SHOWN)
                .map((repository) => repository.fullName)
                .join(", ")}
            >
              +{data.repositories.length - SHOWN}
            </li>
          ) : null}
        </ul>
      </header>
      {data ? (
        <ProjectProvider value={data}>
          <Outlet />
        </ProjectProvider>
      ) : null}
    </section>
  );
}
