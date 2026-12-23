import { useMessages } from "../i18n/index.js";
import { type ReactNode, useState } from "../import.js";

const SHOWN = 8;

export interface FindingGroupProps<T> {
  readonly title: string;
  readonly hint: string;
  readonly items: readonly T[];
  readonly idOf: (item: T) => string;
  readonly render: (item: T) => ReactNode;
}

// One kind of finding: what it is, how many, and the first few, each a row that leads into
// the map. The rest open in place.
export function FindingGroup<T>({ title, hint, items, idOf, render }: FindingGroupProps<T>) {
  const { t } = useMessages("graph");
  const [all, setAll] = useState(false);
  const more = items.length - SHOWN;
  const shown = all || more <= 2 ? items : items.slice(0, SHOWN);
  return (
    <section className="mb-4 flex break-inside-avoid flex-col gap-3 rounded-lg border border-border bg-surface p-5">
      <header>
        <h2 className="m-0 flex items-baseline justify-between gap-2 font-semibold text-base">
          {title}
          <span className="font-normal text-fg-muted text-sm tabular-nums">
            {items.length.toLocaleString("en")}
          </span>
        </h2>
        <p className="m-0 mt-0.5 text-fg-muted text-sm">{hint}</p>
      </header>
      {items.length === 0 ? (
        <p className="m-0 text-fg-muted text-sm">{t("insight.none")}</p>
      ) : (
        <ul className="-mx-2 m-0 flex list-none flex-col p-0">
          {shown.map((item) => (
            <li key={idOf(item)} className="min-w-0">
              {render(item)}
            </li>
          ))}
        </ul>
      )}
      {shown.length < items.length ? (
        <button
          type="button"
          onClick={() => setAll(true)}
          className="-mt-1 cursor-pointer self-start rounded-sm border-0 bg-transparent p-0 font-medium text-primary text-sm hover:underline pointer-coarse:min-h-11"
        >
          {t("graph.detail.more", { count: more })}
        </button>
      ) : null}
    </section>
  );
}

// A row inside a group: what it is on the left, what is known about it on the right.
export const FINDING_ROW =
  "flex min-w-0 items-baseline justify-between gap-4 rounded-md px-2 py-1.5 text-sm transition-colors duration-(--duration-fast) hover:bg-muted";
