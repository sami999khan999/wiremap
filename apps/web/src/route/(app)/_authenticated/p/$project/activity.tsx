import { createFileRoute } from "@tanstack/react-router";
import { type ClientNamespace, Page, ProjectActivityList } from "~/import.js";
import { useProject } from "~/route/-project-context.js";

const MESSAGES = ["activity"] as const satisfies readonly ClientNamespace[];

export const Route = createFileRoute("/(app)/_authenticated/p/$project/activity")({
  staticData: { messages: MESSAGES },
  loader: ({ context }) => context.messages.ensure(MESSAGES),
  component: ProjectActivity,
});

function ProjectActivity() {
  const project = useProject();
  return (
    <Page>
      <ProjectActivityList projectId={project.id} />
    </Page>
  );
}
