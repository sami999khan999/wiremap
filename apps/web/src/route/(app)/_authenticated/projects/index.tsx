import { createFileRoute, Link } from "@tanstack/react-router";
import {
  buttonClassName,
  Can,
  type ClientNamespace,
  Icon,
  Page,
  PageHeader,
  ProjectList,
  ProjectQueries,
  useCapabilities,
  useMessages,
} from "~/import.js";
import { RouteGuard } from "~/route/-guard.js";
import { ProjectLink } from "~/route/-project-link.js";

const MESSAGES = ["project"] as const satisfies readonly ClientNamespace[];
const PAGE = { limit: 100, offset: 0 } as const;

export const Route = createFileRoute("/(app)/_authenticated/projects/")({
  beforeLoad: RouteGuard.requirePermission("member.read"),
  staticData: { messages: MESSAGES },
  loader: async ({ context }) => {
    await Promise.all([
      context.messages.ensure(MESSAGES),
      context.queryClient.ensureQueryData(ProjectQueries.list(context.api, PAGE)),
    ]);
  },
  component: Projects,
});

function Projects() {
  const { t } = useMessages("project");
  const capabilities = useCapabilities();
  return (
    <Page>
      <PageHeader
        title={t("project.title")}
        description={t("project.intro")}
        actions={
          <Can permission="project.create" capabilities={capabilities}>
            <Link to="/projects/new" className={buttonClassName("primary", "no-underline")}>
              <Icon name="plus" size={16} />
              {t("project.new")}
            </Link>
          </Can>
        }
      />
      <ProjectList renderLink={ProjectLink.render} newHref="/projects/new" />
    </Page>
  );
}
