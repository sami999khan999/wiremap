import { createFileRoute } from "@tanstack/react-router";
import {
  type ClientNamespace,
  Page,
  PageHeader,
  useMessages,
  WebhookPanel,
  WebhookQueries,
} from "~/import.js";
import { RouteGuard } from "~/route/-guard.js";

const MESSAGES = ["webhook"] as const satisfies readonly ClientNamespace[];

export const Route = createFileRoute("/(app)/_authenticated/settings/webhooks")({
  beforeLoad: RouteGuard.requirePermission("organization.webhook.manage"),
  staticData: { messages: MESSAGES },
  loader: async ({ context }) => {
    await Promise.all([
      context.messages.ensure(MESSAGES),
      context.queryClient.ensureQueryData(WebhookQueries.list(context.api)),
    ]);
  },
  component: Webhooks,
});

function Webhooks() {
  const { t } = useMessages("webhook");
  return (
    <Page width="embedded">
      <PageHeader title={t("webhook.title")} description={t("webhook.intro")} />
      <WebhookPanel />
    </Page>
  );
}
