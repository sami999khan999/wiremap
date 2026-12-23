import { createFileRoute } from "@tanstack/react-router";
import {
  AiSettingsForm,
  AskQueries,
  type ClientNamespace,
  Page,
  PageHeader,
  useMessages,
} from "~/import.js";
import { RouteGuard } from "~/route/-guard.js";

const MESSAGES = ["ask"] as const satisfies readonly ClientNamespace[];

export const Route = createFileRoute("/(app)/_authenticated/settings/ai")({
  beforeLoad: RouteGuard.requirePermission("organization.ai.manage"),
  staticData: { messages: MESSAGES },
  loader: async ({ context }) => {
    await Promise.all([
      context.messages.ensure(MESSAGES),
      context.queryClient.ensureQueryData(AskQueries.settings(context.api)),
    ]);
  },
  component: AiSettings,
});

function AiSettings() {
  const { t } = useMessages("ask");
  return (
    <Page width="embedded">
      <PageHeader title={t("ai.title")} description={t("ai.intro")} />
      <AiSettingsForm />
    </Page>
  );
}
