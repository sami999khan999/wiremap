import { useMessages } from "../i18n/index.js";
import { type GraphDocument, type ReactNode, RoleDot, ScrollArea, Select } from "../import.js";
import type { ExplorerState, ExplorerView } from "./explorer-model.js";
import { PLAIN_BUTTON, RoleTones } from "./role-tone.js";

const FRAMEWORKS: Readonly<Record<string, string>> = {
  nextjs: "Next.js",
  "tanstack-start": "TanStack Start",
  nestjs: "NestJS",
  laravel: "Laravel",
  react: "React",
};

// A framework's own spelling of its name.
export class Frameworks {
  private constructor() {}

  public static nameOf(id: string): string {
    return FRAMEWORKS[id] ?? id;
  }
}

export interface RoleSidebarProps {
  readonly document: GraphDocument;
  readonly view: ExplorerView;
  readonly state: ExplorerState;
  readonly onState: (change: Partial<ExplorerState>) => void;
}

// Roles with their dots and counts; one click highlights a role, a second clears it. The
// folder, repository and depth filters sit below, in the same column.
export function RoleSidebar({ document, view, state, onState }: RoleSidebarProps) {
  const { t } = useMessages("graph");
  const backend =
    document.frameworks.find((framework) => framework.id !== "react") ?? document.frameworks[0];
  const top = [...new Set(document.files.map((file) => file.path.split("/")[0] ?? ""))]
    .filter(Boolean)
    .sort();
  const repositories = document.meta.repositories.map((repository) => repository.name);

  const filtered = [state.role, state.folder, state.repository].some((each) => each !== null);

  return (
    <ScrollArea className="h-full bg-surface" contentClassName="flex flex-col gap-6 px-2 py-4">
      <section>
        <div className="mb-1 flex h-6 items-center justify-between gap-2 px-2">
          <h2 className="m-0 font-semibold text-fg-muted text-xs">
            {backend
              ? t("graph.roles", { framework: Frameworks.nameOf(backend.id) })
              : t("graph.roles.any")}
          </h2>
          {filtered ? (
            <button
              type="button"
              onClick={() => onState({ role: null, folder: null, repository: null })}
              className={`${PLAIN_BUTTON} ui-arrive rounded-sm px-1 font-medium text-primary text-xs hover:underline`}
            >
              {t("graph.filters.clear")}
            </button>
          ) : null}
        </div>
        <ul className="m-0 flex list-none flex-col p-0">
          {view.roles.map(({ role, count }) => (
            <li key={role}>
              <button
                type="button"
                aria-pressed={state.role === role}
                onClick={() => onState({ role: state.role === role ? null : role })}
                className={`${PLAIN_BUTTON} flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left text-sm transition-colors duration-(--duration-fast) hover:bg-muted aria-pressed:bg-muted aria-pressed:font-medium pointer-coarse:min-h-11 ${state.role && state.role !== role ? "text-fg-muted" : "text-fg"}`}
              >
                <RoleDot tone={RoleTones.of(role)} />
                <span className="flex-1">{role}</span>
                <span className="font-normal text-fg-muted text-xs tabular-nums">{count}</span>
              </button>
            </li>
          ))}
        </ul>
        <p className="m-0 mt-2 px-2 text-fg-muted text-xs">{t("graph.roles.hint")}</p>
      </section>
      <section className="flex flex-col gap-3 px-2">
        <Labelled label={t("graph.filter.folder")}>
          <Select
            label={t("graph.filter.folder")}
            value={state.folder ?? ""}
            onValueChange={(value) =>
              onState({ folder: value === "" ? null : value, expanded: new Set() })
            }
            options={[
              { value: "", label: t("graph.filter.all") },
              ...top.map((folder) => ({ value: folder, label: folder })),
            ]}
          />
        </Labelled>
        {repositories.length > 1 ? (
          <Labelled label={t("graph.filter.repository")}>
            <Select
              label={t("graph.filter.repository")}
              value={state.repository ?? ""}
              onValueChange={(value) => onState({ repository: value === "" ? null : value })}
              options={[
                { value: "", label: t("graph.filter.all") },
                ...repositories.map((name) => ({ value: name, label: name })),
              ]}
            />
          </Labelled>
        ) : null}
        <Labelled label={t("graph.depth")}>
          <Select
            label={t("graph.depth")}
            value={String(state.depth)}
            onValueChange={(value) => onState({ depth: Number(value), expanded: new Set() })}
            options={[
              { value: "0", label: t("graph.depth.auto") },
              { value: "1", label: t("graph.depth.level") },
              ...[2, 3, 4].map((count) => ({
                value: String(count),
                label: t("graph.depth.levels", { count }),
              })),
            ]}
          />
        </Labelled>
      </section>
    </ScrollArea>
  );
}

// The select names itself for a screen reader; this is the same name for the eye.
function Labelled({ label, children }: { readonly label: string; readonly children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <span aria-hidden="true" className="font-medium text-fg-muted text-xs">
        {label}
      </span>
      {children}
    </div>
  );
}
