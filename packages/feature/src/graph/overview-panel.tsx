import { useMessages } from "../i18n/index.js";
import { type GraphDocument, type ReactNode, useMemo } from "../import.js";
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
  const numbers = [
    { label: t("graph.overview.files"), value: document.files.length },
    { label: t("graph.overview.imports"), value: imports },
    { label: t("graph.overview.routes"), value: document.routes.length },
  ];

  return (
    <div className="flex flex-col gap-6 px-2 py-4">
      <section className="flex flex-col gap-3 px-2">
        <dl className="m-0 grid grid-cols-3 gap-2">
          {numbers.map((each) => (
            <div key={each.label} className="flex flex-col-reverse">
              <dt className="text-fg-muted text-xs">{each.label}</dt>
              <dd className="m-0 font-semibold text-xl tabular-nums leading-tight">
                {each.value.toLocaleString("en")}
              </dd>
            </div>
          ))}
        </dl>
        <p className="m-0 text-fg-muted text-sm">
          {document.meta.repositories.map((repository) => repository.name).join(", ")}
          {frameworks.length > 0 ? ` · ${frameworks.join(", ")}` : ""}
        </p>
      </section>
      {notes}
      <PathList
        title={t("graph.overview.mostDepended")}
        paths={leaned.map((entry) => entry.path)}
        onSelect={onSelect}
        note={(path) => importers.get(path)}
      />
      <RouteList title={t("graph.overview.routes")} routes={document.routes} onSelect={onSelect} />
    </div>
  );
}
