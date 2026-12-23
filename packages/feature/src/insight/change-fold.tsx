import { useMessages } from "../i18n/index.js";
import { Fold, Icon, type ReactNode, useId, useState } from "../import.js";

const SHOWN = 12;

export interface ChangeFoldProps {
  readonly title: string;
  readonly items: readonly string[];
  readonly open?: boolean;
  // What came is green and what went is red, beside a sign that says the same.
  readonly tone?: "added" | "removed";
  readonly render: (item: string) => ReactNode;
}

const TONE = { added: "text-success", removed: "text-danger" } as const;

// A list behind its own heading: how many, and the list itself when it is opened.
export function ChangeFold({ title, items, open = true, tone, render }: ChangeFoldProps) {
  const { t } = useMessages("graph");
  const id = useId();
  const [shown, setShown] = useState(open);
  const [all, setAll] = useState(false);
  const more = items.length - SHOWN;
  const rows = all || more <= 2 ? items : items.slice(0, SHOWN);
  return (
    <div>
      <button
        type="button"
        aria-expanded={shown}
        aria-controls={id}
        onClick={() => setShown(!shown)}
        className="-mx-2 flex h-8 cursor-pointer items-center gap-2 rounded-md border-0 bg-transparent px-2 font-medium text-sm hover:bg-muted pointer-coarse:h-11"
      >
        <Icon
          name="chevron-right"
          size={14}
          className={`text-fg-muted transition-transform duration-(--duration-fast) ${shown ? "rotate-90" : ""}`}
        />
        <span className={tone ? TONE[tone] : undefined}>{title}</span>
        <span className="font-normal text-fg-muted text-xs tabular-nums">{items.length}</span>
      </button>
      <Fold open={shown} id={id}>
        <ul className="m-0 flex list-none flex-col p-0 pt-0.5 pb-2 pl-5.5 text-sm">
          {rows.map((item) => (
            <li key={item} className="flex min-w-0 py-1">
              {render(item)}
            </li>
          ))}
          {rows.length < items.length ? (
            <li>
              <button
                type="button"
                onClick={() => setAll(true)}
                className="cursor-pointer border-0 bg-transparent p-0 py-1 font-medium text-primary hover:underline pointer-coarse:min-h-11"
              >
                {t("graph.detail.more", { count: more })}
              </button>
            </li>
          ) : null}
        </ul>
      </Fold>
    </div>
  );
}
