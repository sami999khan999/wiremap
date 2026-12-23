import { useMessages } from "../i18n/index.js";
import { CutText, type GraphDocument, Icon, Popover, useMemo } from "../import.js";

const LISTED = 50;

// Says that some imports lead nowhere on the map, and which: a missing alias is usually one
// name repeated across many files. A note and not a banner, because the map is still right.
export function PartialNote({ document }: { readonly document: GraphDocument }) {
  const { t } = useMessages("graph");
  const { resolved, total } = document.coverage;
  const rows = useMemo(() => {
    const bySpecifier = new Map<string, number>();
    for (const miss of document.unresolved)
      bySpecifier.set(miss.specifier, (bySpecifier.get(miss.specifier) ?? 0) + 1);
    return [...bySpecifier].toSorted((a, b) => b[1] - a[1]).slice(0, LISTED);
  }, [document]);
  const missing = total - resolved;
  if (missing <= 0) return null;
  const label = t(missing === 1 ? "graph.partial.one" : "graph.partial.many", { count: missing });

  return (
    <Popover
      label={label}
      trigger={
        <>
          <Icon name="alert" size={16} className="text-warning" />
          <span className="@4xl:inline hidden">{label}</span>
          <span aria-hidden="true" className="@4xl:hidden tabular-nums">
            {missing}
          </span>
        </>
      }
      variant="ghost"
      align="end"
      triggerClassName="px-2.5 font-normal text-fg-muted hover:text-fg"
    >
      <div className="flex w-80 max-w-full flex-col gap-3 p-3">
        <p className="m-0 font-medium text-sm">{label}</p>
        <p className="m-0 text-fg-muted text-sm">
          {t("graph.partial.description", { resolved, total })}
        </p>
        {rows.length > 0 ? (
          <ul className="ui-scroll-y m-0 flex max-h-64 list-none flex-col gap-1 p-0">
            {rows.map(([specifier, count]) => (
              <li key={specifier} className="flex items-baseline justify-between gap-3 text-sm">
                <CutText className="font-mono text-xs">{specifier}</CutText>
                <span className="shrink-0 text-fg-muted text-xs tabular-nums">×{count}</span>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </Popover>
  );
}
