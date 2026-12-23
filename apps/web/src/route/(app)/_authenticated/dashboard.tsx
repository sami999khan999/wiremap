import { createFileRoute, Link } from "@tanstack/react-router";
import {
  buttonClassName,
  Can,
  CapabilitySet,
  type ClientNamespace,
  Icon,
  Page,
  PageHeader,
  ProjectList,
  ProjectQueries,
  RecentActivityList,
  useCapabilities,
  useMessages,
  useSession,
} from "~/import.js";
import { ProjectLink } from "~/route/-project-link.js";

const MESSAGES = ["nav", "project", "activity"] as const satisfies readonly ClientNamespace[];

const PAGE = { limit: 100, offset: 0 } as const;

// Behind the session guard its layout already applies: the projects a person can open, and
// what happened lately.
export const Route = createFileRoute("/(app)/_authenticated/dashboard")({
  staticData: { messages: MESSAGES },
  loader: async ({ context }) => {
    // The same key the `<Can>` around the list asks below, so a member who cannot see it
    // issues no query rather than one the procedure refuses.
    const listed = CapabilitySet.from(context.capabilities).can("member.read")
      ? context.queryClient.ensureQueryData(ProjectQueries.list(context.api, PAGE))
      : Promise.resolve(null);
    await Promise.all([context.messages.ensure(MESSAGES), listed]);
  },
  component: Dashboard,
});

function Dashboard() {
  const { t } = useMessages("nav");
  const { t: project } = useMessages("project");
  const { t: activity } = useMessages("activity");
  const shell = useMessages("common");
  const { user } = useSession();
  const capabilities = useCapabilities();

  // The session already carries every membership with its role, so naming the current one
  // costs no query.
  const active = user?.organizations.find((entry) => entry.id === user.activeOrganizationId);

  return (
    <Page>
      <PageHeader
        title={t("nav.home.title", { organization: active?.name ?? shell.t("state.empty") })}
        {...(active ? { description: t("nav.home.role", { role: active.roleName }) } : {})}
        actions={
          <Can permission="project.create" capabilities={capabilities}>
            <Link to="/projects/new" className={buttonClassName()}>
              <Icon name="plus" size={16} />
              {project("project.new")}
            </Link>
          </Can>
        }
      />
      {
        // What a person comes here for: their projects. Every other page is one press away
        // in the sidebar, so it is not listed a second time.
      }
      <Can permission="member.read" capabilities={capabilities}>
        <ProjectList renderLink={ProjectLink.render} newHref="/projects/new" />
      </Can>
      <Can permission="audit.log.read" capabilities={capabilities}>
        <section>
          <div className="flex items-baseline justify-between gap-3">
            <h2>{activity("activity.recent")}</h2>
            <Link to="/settings/audit" className="font-medium text-sm">
              {activity("activity.seeAll")}
            </Link>
          </div>
          <RecentActivityList />
        </section>
      </Can>
    </Page>
  );
}
