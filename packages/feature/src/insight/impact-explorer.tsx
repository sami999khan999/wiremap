import { GraphSearch, PathLabel } from "../graph/index.js";
import { useMessages } from "../i18n/index.js";
import {
  CutText,
  type GraphDocument,
  GraphIndex,
  IconButton,
  type ReactNode,
  useMemo,
} from "../import.js";
import { ChangeFold } from "./change-fold.js";
import type { RenderPath } from "./path-link.js";

export interface ImpactExplorerProps {
  readonly document: GraphDocument;
  readonly path: string | null;
  readonly onPath: (path: string | null) => void;
  readonly renderPath: RenderPath;
}

// "What does changing this file touch?": its dependents by distance, and every route whose
// handler is among them. API edges are left out: a call reaching a route is not an import.
export function ImpactExplorer({ document, path, onPath, renderPath }: ImpactExplorerProps) {
  const { t } = useMessages("graph");
  const index = useMemo(
    () =>
      GraphIndex.from({
        files: document.files,
        edges: document.edges.filter((edge) => edge.kind !== "api"),
      }),
    [document],
  );
  const known = path !== null && index.has(path);
  const reached = useMemo(() => (known && path ? index.impact(path) : []), [index, path, known]);
  const byDepth = new Map<number, string[]>();
  for (const each of reached)
    byDepth.set(each.depth, [...(byDepth.get(each.depth) ?? []), each.path]);
  const touched = new Set([...(path ? [path] : []), ...reached.map((each) => each.path)]);
  const routes = known ? document.routes.filter((route) => touched.has(route.file)) : [];

  return (
    <section className="flex flex-col gap-4 rounded-lg border border-border bg-surface p-5">
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div>
          <h2 className="m-0 font-semibold text-base">{t("impact.title")}</h2>
          <p className="m-0 mt-0.5 text-fg-muted text-sm">{t("impact.intro")}</p>
        </div>
        <GraphSearch
          document={document}
          onSelect={onPath}
          label={t("impact.placeholder")}
          hotkey={false}
        />
      </header>
      {known && path ? (
        <div className="ui-arrive flex flex-col gap-4 border-border border-t pt-4">
          <div className="flex items-start gap-2">
            <div className="min-w-0 flex-1">
              <p className="m-0 font-medium text-sm">
                <PathLabel path={path} />
              </p>
              <p className="m-0 mt-0.5 text-fg-muted text-sm">
                {reached.length === 0
                  ? t("graph.detail.impactNone")
                  : t(
                      reached.length === 1
                        ? "graph.detail.impactCount.one"
                        : "graph.detail.impactCount",
                      { count: reached.length },
                    )}
              </p>
            </div>
            <IconButton
              size="sm"
              icon="x"
              label={t("graph.detail.close")}
              onClick={() => onPath(null)}
            />
          </div>
          <div className="grid gap-x-8 gap-y-4 lg:grid-cols-2">
            <div className="flex min-w-0 flex-col gap-1">
              {[...byDepth].map(([depth, paths]) => (
                <ChangeFold
                  key={`${path}:${depth}`}
                  title={t(depth === 1 ? "impact.depth.direct" : "impact.depth", { depth })}
                  items={paths}
                  open={depth === 1}
                  render={(each): ReactNode => renderPath(each, <PathLabel path={each} />)}
                />
              ))}
            </div>
            <div className="min-w-0">
              <h3 className="m-0 mb-1 flex h-8 items-center gap-2 font-medium text-sm">
                {t("impact.routes")}
                <span className="font-normal text-fg-muted text-xs tabular-nums">
                  {routes.length}
                </span>
              </h3>
              {routes.length === 0 ? (
                <p className="m-0 text-fg-muted text-sm">{t("impact.routes.none")}</p>
              ) : (
                <ul className="m-0 flex list-none flex-col p-0 text-sm">
                  {routes.map((route) => (
                    <li key={route.id} className="flex min-w-0 items-baseline py-1">
                      <span className="w-14 shrink-0 font-medium text-primary text-xs">
                        {route.method}
                      </span>
                      <CutText className="flex-1">{route.path}</CutText>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
