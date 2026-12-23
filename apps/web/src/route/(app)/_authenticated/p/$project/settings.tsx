import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { type ClientNamespace, Page, ProjectSettings, z } from "~/import.js";
import { useProject } from "~/route/-project-context.js";

const MESSAGES = ["team", "member"] as const satisfies readonly ClientNamespace[];

const Search = z.object({
  tab: z.enum(["general", "repositories", "access", "delete"]).optional().catch(undefined),
});

export const Route = createFileRoute("/(app)/_authenticated/p/$project/settings")({
  validateSearch: Search,
  staticData: { messages: MESSAGES },
  loader: ({ context }) => context.messages.ensure(MESSAGES),
  component: ProjectSettingsPage,
});

function ProjectSettingsPage() {
  const project = useProject();
  const { tab } = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  return (
    <Page>
      <ProjectSettings
        project={project}
        tab={tab ?? "general"}
        onTab={(next) => void navigate({ search: { tab: next } })}
        onDeleted={() => void navigate({ to: "/projects" })}
      />
    </Page>
  );
}
