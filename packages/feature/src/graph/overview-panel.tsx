import { useMessages } from "../i18n/index.js";
import { type GraphDocument, type ReactNode, useMemo } from "../import.js";
import { PANEL, PanelFacts } from "./panel-section.js";
import { PathList } from "./path-list.js";
import { Frameworks } from "./role-sidebar.js";
import { RouteList } from "./route-list.js";

// The project at a glance: what was scanned, how much of it, the files the most others lean
// on, and its routes. Every row leads onto the map.
export function OverviewPanel({
  document,
  onSelect,
  notes,
}: {
  readonly document: GraphDocument;
  readonly onSelect: (path: string) => void;
  readonly notes?: ReactNode;
}) {
  const { t } = useMessages("graph");
  const imports = document.edges.filter((edge) => edge.kind === "import").length;
  const leaned = document.insights.mostDepended;
  const importers = useMemo(
    () => new Map(leaned.map((entry) => [entry.path, entry.dependents])),
    [leaned],
  );
  const frameworks = [
    ...new Set(document.frameworks.map((framework) => Frameworks.nameOf(framework.id))),
  ];
  const facts = [
    { label: t("graph.overview.files"), value: document.files.length },
    { label: t("graph.overview.imports"), value: imports },
    { label: t("graph.overview.routes"), value: document.routes.length },
  ];

  return (
    <div className={PANEL}>
      <header className="flex flex-col gap-4 p-4">
        <div>
          <h2 className="m-0 break-words font-semibold text-base leading-tight">
            {document.meta.repositories.map((repository) => repository.name).join(", ")}
          </h2>
          {frameworks.length > 0 ? (
            <p className="m-0 mt-1 text-fg-muted text-sm">{frameworks.join(", ")}</p>
          ) : null}
        </div>
        <PanelFacts facts={facts} />
      </header>
      <div className="p-4">{notes}</div>
      <PathList
        title={t("graph.overview.mostDepended")}
        paths={leaned.map((entry) => entry.path)}
        onSelect={onSelect}
        note={{ unit: t("graph.overview.importers"), of: (path) => importers.get(path) }}
      />
      <RouteList title={t("graph.overview.routes")} routes={document.routes} onSelect={onSelect} />
    </div>
  );
}
