import { createFileRoute } from "@tanstack/react-router";
import { ActivityList, type ClientNamespace, Page, PageHeader, useMessages } from "~/import.js";
import { RouteGuard } from "~/route/-guard.js";

const MESSAGES = ["activity"] as const satisfies readonly ClientNamespace[];

export const Route = createFileRoute("/(app)/_authenticated/settings/audit")({
  beforeLoad: RouteGuard.requirePermission("audit.log.read"),
  staticData: { messages: MESSAGES },
  loader: ({ context }) => context.messages.ensure(MESSAGES),
  component: Audit,
});

function Audit() {
  const { t } = useMessages("activity");

  return (
    <Page width="embedded">
      <PageHeader title={t("activity.title")} description={t("activity.intro")} />
      <ActivityList />
    </Page>
  );
}
