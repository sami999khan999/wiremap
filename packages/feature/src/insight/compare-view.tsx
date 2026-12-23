import { PathLabel } from "../graph/index.js";
import { useMessages } from "../i18n/index.js";
import { CutText, GraphDiff, type GraphDocument, type ReactNode, useMemo } from "../import.js";
import { ChangeFold } from "./change-fold.js";
import type { RenderPath } from "./path-link.js";

const ARROW = " → ";

function Changes({
  title,
  added,
  removed,
  words,
  render,
}: {
  readonly title: string;
  readonly added: readonly string[];
  readonly removed: readonly string[];
  readonly words: { readonly added: string; readonly removed: string };
  readonly render: (item: string) => ReactNode;
}) {
  const { t } = useMessages("graph");
  return (
    <section className="mb-4 flex break-inside-avoid flex-col gap-2 rounded-lg border border-border bg-surface p-5">
      <h2 className="m-0 font-semibold text-base">{title}</h2>
      {added.length === 0 && removed.length === 0 ? (
        <p className="m-0 text-fg-muted text-sm">{t("compare.same")}</p>
      ) : null}
      {added.length > 0 ? (
        <ChangeFold title={words.added} tone="added" items={added} render={render} />
      ) : null}
      {removed.length > 0 ? (
        <ChangeFold title={words.removed} tone="removed" items={removed} render={render} />
      ) : null}
    </section>
  );
}

// Two scans side by side as what changed: files, imports, routes, and cycles that came or
// went. Computed here from the two documents with the same diff the server uses.
export function CompareView({
  before,
  after,
  renderPath,
}: {
  readonly before: GraphDocument;
  readonly after: GraphDocument;
  readonly renderPath: RenderPath;
}) {
  const { t } = useMessages("graph");
  const changes = useMemo(() => GraphDiff.between(before, after), [before, after]);
  const words = { added: t("compare.added"), removed: t("compare.removed") };
  const edge = (each: { from: string; to: string; kind: string }) =>
    `${each.from}${ARROW}${each.to}${each.kind === "import" ? "" : ` (${each.kind})`}`;
  // The two names, with both whole paths behind them.
  const between = (text: string) => (
    <CutText full={text}>
      {text
        .split(ARROW)
        .map((path) => path.slice(path.lastIndexOf("/") + 1))
        .join(ARROW)}
    </CutText>
  );

  return (
    <div className="-mb-4 gap-4 lg:columns-2">
      <Changes
        title={t("compare.files")}
        added={changes.files.added}
        removed={changes.files.removed}
        words={words}
        render={(path) => renderPath(path, <PathLabel path={path} />)}
      />
      <Changes
        title={t("compare.edges")}
        added={changes.edges.added.map(edge)}
        removed={changes.edges.removed.map(edge)}
        words={words}
        render={between}
      />
      <Changes
        title={t("compare.routes")}
        added={changes.routes.added}
        removed={changes.routes.removed}
        words={words}
        render={(route) => <CutText>{route}</CutText>}
      />
      <Changes
        title={t("compare.cycles")}
        added={changes.cycles.introduced.map((cycle) => cycle.join(ARROW))}
        removed={changes.cycles.fixed.map((cycle) => cycle.join(ARROW))}
        words={{ added: t("compare.cyclesIntroduced"), removed: t("compare.cyclesFixed") }}
        render={between}
      />
    </div>
  );
}
