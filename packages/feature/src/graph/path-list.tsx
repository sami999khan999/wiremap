import { useMessages } from "../i18n/index.js";
import { CutText, type ReactNode, useState } from "../import.js";
import { PanelSection } from "./panel-section.js";
import { PLAIN_BUTTON } from "./role-tone.js";

const SHOWN = 6;

const ROW = `${PLAIN_BUTTON} flex w-full min-w-0 items-center gap-3 rounded-md px-2 py-1.5 text-left text-sm transition-colors duration-(--duration-fast) hover:bg-muted pointer-coarse:min-h-11`;

// Names a framework or a language gives to many files. Alone they say nothing.
const SHARED = /^(?:index|page|layout|route|loading|error|import|main|mod|lib)\.\w+$/;

// Folders that are in every package, so they tell no two files apart either.
const PLAIN = new Set(["src", "lib", "app"]);

// A shared name with as much of its path as sets it apart: `contracts/src/index.ts`.
const nameOf = (path: string): string => {
  const parts = path.split("/");
  let from = parts.length - 1;
  if (!SHARED.test(parts[from] ?? "")) return parts[from] ?? path;
  while (from > 0) {
    from -= 1;
    if (!PLAIN.has(parts[from] ?? "")) break;
  }
  return parts.slice(from).join("/");
};

// A file as its name with its folder after it: the name is what is looked for, and it is the
// part that must not be cut.
export function PathLabel({ path }: { readonly path: string }) {
  const cut = path.lastIndexOf("/") + 1;
  const folder = path.slice(0, Math.max(0, cut - 1));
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
  // The number at the end of a row, and what it counts.
  readonly note?: { readonly unit: string; readonly of: (path: string) => ReactNode };
}

// Files under a heading, each a name over its folder, so names and numbers make two columns.
// The first few at first. Nothing is drawn for none.
export function PathList({ title, paths, onSelect, within, note }: PathListProps) {
  const { t } = useMessages("graph");
  const [all, setAll] = useState(false);
  if (paths.length === 0) return null;
  const more = paths.length - SHOWN;
  const shown = all || more <= 2 ? paths : paths.slice(0, SHOWN);

  return (
    <PanelSection title={title} {...(note ? { unit: note.unit } : { count: paths.length })}>
      <ul className="m-0 flex list-none flex-col p-0">
        {shown.map((path) => {
          const folder = path.slice(within ? within.length + 1 : 0, path.lastIndexOf("/"));
          const nested = path.lastIndexOf("/") > (within?.length ?? 0);
          return (
            <li key={path}>
              <button type="button" onClick={() => onSelect(path)} className={ROW}>
                <span className="flex min-w-0 flex-1 flex-col">
                  <CutText full={path}>{nested ? nameOf(path) : path.split("/").pop()}</CutText>
                  {nested ? (
                    <CutText full={path} className="text-fg-muted text-xs">
                      {folder}
                    </CutText>
                  ) : null}
                </span>
                {note ? (
                  <span className="shrink-0 text-fg-muted text-sm tabular-nums">
                    {note.of(path)}
                  </span>
                ) : null}
              </button>
            </li>
          );
        })}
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
    </PanelSection>
  );
}
