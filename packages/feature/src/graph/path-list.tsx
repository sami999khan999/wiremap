import { useMessages } from "../i18n/index.js";
import { CutText, type ReactNode, useState } from "../import.js";
import { PLAIN_BUTTON } from "./role-tone.js";

const SHOWN = 12;

const ROW = `${PLAIN_BUTTON} flex w-full min-w-0 items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm transition-colors duration-(--duration-fast) hover:bg-muted pointer-coarse:min-h-11`;

// A file as its name with its folder after it: the name is what is looked for, and it is the
// part that must not be cut.
export function PathLabel({
  path,
  within = "",
}: {
  readonly path: string;
  readonly within?: string;
}) {
  const cut = path.lastIndexOf("/") + 1;
  const folder = path.slice(within === "" ? 0 : within.length + 1, Math.max(0, cut - 1));
  return (
    <CutText full={path} className="flex-1">
      {path.slice(cut)}
      {folder ? <span className="ml-2 text-fg-muted text-xs">{folder}</span> : null}
    </CutText>
  );
}

export interface PathListProps {
  readonly title: string;
  readonly paths: readonly string[];
  readonly onSelect: (path: string) => void;
  // The folder every path is in, left out of each.
  readonly within?: string;
  // What stands at the end of a row.
  readonly note?: (path: string) => ReactNode;
}

// Files under a heading with their number, a dozen at first. Nothing is drawn for none.
export function PathList({ title, paths, onSelect, within, note }: PathListProps) {
  const { t } = useMessages("graph");
  const [all, setAll] = useState(false);
  if (paths.length === 0) return null;
  const more = paths.length - SHOWN;
  const shown = all || more <= 2 ? paths : paths.slice(0, SHOWN);

  return (
    <section>
      <PanelTitle count={paths.length}>{title}</PanelTitle>
      <ul className="m-0 flex list-none flex-col p-0">
        {shown.map((path) => (
          <li key={path}>
            <button type="button" onClick={() => onSelect(path)} className={ROW}>
              <PathLabel path={path} {...(within ? { within } : {})} />
              {note ? <span className="shrink-0 text-fg-muted text-xs">{note(path)}</span> : null}
            </button>
          </li>
        ))}
      </ul>
      {shown.length < paths.length ? (
        <button
          type="button"
          onClick={() => setAll(true)}
          className={`${ROW} font-medium text-primary`}
        >
          {t("graph.detail.more", { count: more })}
        </button>
      ) : null}
    </section>
  );
}

// A heading inside a side panel, with how many there are.
export function PanelTitle({
  count,
  children,
}: {
  readonly count?: number;
  readonly children: ReactNode;
}) {
  return (
    <h3 className="m-0 mb-1 flex items-baseline justify-between gap-2 px-2 font-semibold text-fg-muted text-xs">
      {children}
      {count === undefined ? null : <span className="font-normal tabular-nums">{count}</span>}
    </h3>
  );
}
