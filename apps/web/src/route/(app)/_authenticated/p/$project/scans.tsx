import { createFileRoute } from "@tanstack/react-router";
import { Page, ScanHistory } from "~/import.js";
import { useProject } from "~/route/-project-context.js";

export const Route = createFileRoute("/(app)/_authenticated/p/$project/scans")({
  component: ProjectScans,
});

function ProjectScans() {
  const project = useProject();
  return (
    <Page>
      <ScanHistory projectId={project.id} />
    </Page>
  );
}
