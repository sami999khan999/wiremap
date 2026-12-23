import { useMessages } from "../i18n/index.js";
import { CutText, type GraphDocument, useState } from "../import.js";
import { PanelTitle } from "./path-list.js";
import { PLAIN_BUTTON } from "./role-tone.js";

const SHOWN = 8;

export interface RouteListProps {
  readonly title: string;
  readonly routes: GraphDocument["routes"];
  // Goes to the file a route is in. Without it the file is the one being looked at.
  readonly onSelect?: (path: string) => void;
}

// Routes as a method and a path, each with the line it is on.
export function RouteList({ title, routes, onSelect }: RouteListProps) {
  const { t } = useMessages("graph");
  const [all, setAll] = useState(false);
  if (routes.length === 0) return null;
  const more = routes.length - SHOWN;
  const shown = all || more <= 2 ? routes : routes.slice(0, SHOWN);

  return (
    <section>
      <PanelTitle count={routes.length}>{title}</PanelTitle>
      <ul className="m-0 flex list-none flex-col p-0">
        {shown.map((route) => {
          const row = (
            <>
              <span className="w-14 shrink-0 font-medium text-primary text-xs">{route.method}</span>
              <CutText className="flex-1">{route.path}</CutText>
              <CutText
                full={`${route.file}:${route.line}`}
                className="ml-2 max-w-[45%] shrink-0 text-fg-muted text-xs tabular-nums"
              >
                {onSelect ? `${route.file.split("/").pop()}:${route.line}` : `:${route.line}`}
              </CutText>
            </>
          );
          return (
            <li key={route.id}>
              {onSelect ? (
                <button
                  type="button"
                  onClick={() => onSelect(route.file)}
                  className={`${PLAIN_BUTTON} flex w-full min-w-0 items-baseline rounded-md px-2 py-1.5 text-left text-sm transition-colors duration-(--duration-fast) hover:bg-muted pointer-coarse:min-h-11 pointer-coarse:items-center`}
                >
                  {row}
                </button>
              ) : (
                <div className="flex items-baseline px-2 py-1.5 text-sm">{row}</div>
              )}
            </li>
          );
        })}
      </ul>
      {shown.length < routes.length ? (
        <button
          type="button"
          onClick={() => setAll(true)}
          className={`${PLAIN_BUTTON} w-full rounded-md px-2 py-1.5 text-left font-medium text-primary text-sm hover:bg-muted pointer-coarse:min-h-11`}
        >
          {t("graph.detail.more", { count: more })}
        </button>
      ) : null}
    </section>
  );
}
