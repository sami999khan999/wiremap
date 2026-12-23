import { PathLabel } from "../graph/index.js";
import { useMessages } from "../i18n/index.js";
import { CutText, type GraphDocument, type ReactNode, useState } from "../import.js";
import { CycleRing } from "./cycle-ring.js";
import { FINDING_ROW, FindingGroup } from "./finding-group.js";
import type { RenderPath } from "./path-link.js";

// A big cycle is read by its first files; the ring says how many there are.
const CYCLE_SHOWN = 4;

function Cycle({
  cycle,
  renderPath,
}: {
  readonly cycle: readonly string[];
  readonly renderPath: RenderPath;
}) {
  const { t } = useMessages("graph");
  const [all, setAll] = useState(false);
  const more = cycle.length - CYCLE_SHOWN;
  const shown = all || more <= 1 ? cycle : cycle.slice(0, CYCLE_SHOWN);
  return (
    <div className="flex items-start gap-3 border-border border-b px-2 py-3">
      <CycleRing size={cycle.length} />
      <div className="min-w-0 flex-1">
        <p className="m-0 text-fg-muted text-xs">
          {t("insight.cycles.files", { count: cycle.length })}
        </p>
        <ol className="m-0 flex list-none flex-col p-0 text-sm">
          {shown.map((path) => (
            <li key={path} className="flex min-w-0 py-1">
              {renderPath(path, <PathLabel path={path} />)}
            </li>
          ))}
        </ol>
        {shown.length < cycle.length ? (
          <button
            type="button"
            onClick={() => setAll(true)}
            className="cursor-pointer border-0 bg-transparent p-0 font-medium text-primary text-sm hover:underline pointer-coarse:min-h-11"
          >
            {t("graph.detail.more", { count: more })}
          </button>
        ) : null}
      </div>
    </div>
  );
}

// What a scan computes about a project, each entry a link into the map.
export function InsightsOverview({
  document,
  renderPath,
}: {
  readonly document: GraphDocument;
  readonly renderPath: RenderPath;
}) {
  const { t } = useMessages("graph");
  const { insights } = document;
  const routes = new Map(document.routes.map((route) => [route.id, route]));
  const row = (left: ReactNode, right: ReactNode) => (
    <div className={FINDING_ROW}>
      {left}
      {right}
    </div>
  );

  return (
    // Columns rather than a grid: the groups are of very different heights.
    <div className="-mb-4 gap-4 lg:columns-2">
      <FindingGroup
        title={t("insight.cycles")}
        hint={t("insight.cycles.hint")}
        items={insights.cycles}
        idOf={(cycle) => cycle.join("|")}
        render={(cycle) => <Cycle cycle={cycle} renderPath={renderPath} />}
      />
      <FindingGroup
        title={t("insight.unguarded")}
        hint={t("insight.unguarded.hint")}
        items={insights.unguardedRoutes}
        idOf={(id) => id}
        render={(id) => {
          const route = routes.get(id);
          if (!route) return row(<CutText>{id}</CutText>, null);
          return row(
            <span className="flex min-w-0 flex-1 items-baseline">
              <span className="w-14 shrink-0 font-medium text-primary text-xs">{route.method}</span>
              <CutText className="flex-1">{route.path}</CutText>
            </span>,
            <span className="flex min-w-0 max-w-[45%] shrink-0 text-xs">
              {renderPath(
                route.file,
                <CutText full={`${route.file}:${route.line}`} className="text-fg-muted">
                  {route.file.split("/").pop()}:{route.line}
                </CutText>,
              )}
            </span>,
          );
        }}
      />
      <FindingGroup
        title={t("insight.mostDepended")}
        hint={t("insight.mostDepended.hint")}
        items={insights.mostDepended}
        idOf={(entry) => entry.path}
        render={(entry) =>
          row(
            renderPath(entry.path, <PathLabel path={entry.path} />),
            <span className="shrink-0 text-fg-muted text-xs tabular-nums">{entry.dependents}</span>,
          )
        }
      />
      <FindingGroup
        title={t("insight.unusedFiles")}
        hint={t("insight.unusedFiles.hint")}
        items={insights.unusedFiles}
        idOf={(path) => path}
        render={(path) => row(renderPath(path, <PathLabel path={path} />), null)}
      />
      <FindingGroup
        title={t("insight.unusedExports")}
        hint={t("insight.unusedExports.hint")}
        items={insights.unusedExports}
        idOf={(entry) => `${entry.path}#${entry.name}`}
        render={(entry) =>
          row(
            <CutText className="flex-1">{entry.name}</CutText>,
            <span className="flex min-w-0 max-w-[55%] text-xs">
              {renderPath(entry.path, <PathLabel path={entry.path} />)}
            </span>,
          )
        }
      />
    </div>
  );
}
