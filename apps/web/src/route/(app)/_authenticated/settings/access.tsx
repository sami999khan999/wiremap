import { createFileRoute } from "@tanstack/react-router";
import {
  type ClientNamespace,
  Page,
  PageHeader,
  ProjectAccessMatrix,
  ProjectQueries,
  useMessages,
} from "~/import.js";
import { RouteGuard } from "~/route/-guard.js";

const MESSAGES = ["project"] as const satisfies readonly ClientNamespace[];

export const Route = createFileRoute("/(app)/_authenticated/settings/access")({
  beforeLoad: RouteGuard.requirePermission("project.access.overview"),
  staticData: { messages: MESSAGES },
  loader: async ({ context }) => {
    await Promise.all([
      context.messages.ensure(MESSAGES),
      context.queryClient.ensureQueryData(ProjectQueries.accessOverview(context.api)),
    ]);
  },
  component: Access,
});

function Access() {
  const { t } = useMessages("project");
  return (
    <Page width="embedded">
      <PageHeader
        title={t("project.accessOverview.title")}
        description={t("project.accessOverview.intro")}
      />
      <ProjectAccessMatrix />
    </Page>
  );
}
