import { createContext, type ProjectDto, useContext } from "~/import.js";

// The project every page under `/p/$project` is about. Its layout loads it once and draws a
// page only when it is there.
const ProjectContext = createContext<ProjectDto | null>(null);

export const ProjectProvider = ProjectContext.Provider;

export function useProject(): ProjectDto {
  const project = useContext(ProjectContext);
  if (!project) throw new Error("useProject must be used under the project's layout.");
  return project;
}
