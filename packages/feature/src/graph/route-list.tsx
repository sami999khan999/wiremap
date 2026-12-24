import { useMessages } from "../i18n/index.js";
import { CutText, Fold, type GraphDocument, Icon, useId, useMemo, useState } from "../import.js";
import { PanelSection } from "./panel-section.js";
import { PLAIN_BUTTON } from "./role-tone.js";
import { type RouteGroup, RouteGroups } from "./route-groups.js";

type Route = GraphDocument["routes"][number];

const ROW = "flex w-full min-w-0 items-baseline rounded-md px-2 py-1.5 text-left text-sm";
const PRESSED = `${PLAIN_BUTTON} ${ROW} transition-colors duration-(--duration-fast) hover:bg-muted pointer-coarse:min-h-11 pointer-coarse:items-center`;

export interface RouteListProps {
  readonly title: string;
  readonly routes: GraphDocument["routes"];
  // Goes to the file a route is in. Without it the file is the one being looked at, and a
  // row says its line instead.
  readonly onSelect?: (path: string) => void;
}

// Routes as a method and a path. Many are folded under the paths they share.
export function RouteList({ title, routes, onSelect }: RouteListProps) {
  const groups = useMemo(() => RouteGroups.of(routes), [routes]);
  const [first] = groups;
  if (!first || routes.length === 0) return null;

  return (
    <PanelSection title={title} count={routes.length}>
      {groups.length === 1 ? (
        <Rows routes={first.routes} prefix="/" onSelect={onSelect} />
      ) : (
        <div className="flex flex-col">
          {groups.map((group) => (
            <Group key={group.prefix} group={group} onSelect={onSelect} />
          ))}
        </div>
      )}
    </PanelSection>
  );
}

function Group({
  group,
  onSelect,
}: {
  readonly group: RouteGroup;
  readonly onSelect: RouteListProps["onSelect"];
}) {
  const { t } = useMessages("graph");
  const id = useId();
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
        className={`${PRESSED} items-center gap-2`}
      >
        <Icon
          name="chevron-right"
          size={14}
          className={`shrink-0 text-fg-muted transition-transform duration-(--duration-fast) ${open ? "rotate-90" : ""}`}
        />
        <CutText className="flex-1">
          {group.prefix === "/" ? t("graph.routes.other") : group.prefix}
        </CutText>
        <span className="shrink-0 text-fg-muted text-xs tabular-nums">{group.routes.length}</span>
      </button>
      <Fold open={open} id={id}>
        <div className="ml-[15px] border-0 border-border border-l border-solid pb-1 pl-2">
          <Rows routes={group.routes} prefix={group.prefix} onSelect={onSelect} />
        </div>
      </Fold>
    </div>
  );
}

function Rows({
  routes,
  prefix,
  onSelect,
}: {
  readonly routes: readonly Route[];
  readonly prefix: string;
  readonly onSelect: RouteListProps["onSelect"];
}) {
  const { t } = useMessages("graph");
  return (
    <ul className="m-0 flex list-none flex-col p-0">
      {routes.map((route) => {
        const row = (
          <>
            <span className="w-14 shrink-0 font-medium text-primary text-xs">{route.method}</span>
            <CutText full={route.path} className="flex-1">
              {RouteGroups.within(route, prefix)}
            </CutText>
          </>
        );
        return (
          <li key={route.id}>
            {onSelect ? (
              <button
                type="button"
                aria-label={`${route.method} ${route.path}`}
                onClick={() => onSelect(route.file)}
                className={PRESSED}
              >
                {row}
              </button>
            ) : (
              <div className={ROW}>
                {row}
                <span className="ml-2 shrink-0 text-fg-muted text-xs tabular-nums">
                  {t("graph.detail.line", { line: route.line })}
                </span>
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
