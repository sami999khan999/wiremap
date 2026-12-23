import { cn } from "../../class-name/index.js";
import { type ReactNode, useEffect, useMemo, useRef, useState } from "../../import.js";
import { Icon } from "../icon/index.js";
import { Skeleton } from "../skeleton/index.js";

// `id` is the only field this component knows about: React needs a key and `onRowClick`
// needs something to hand back.
export interface TableRow {
  readonly id: string;
}

export interface TableColumn<TRow extends TableRow> {
  readonly key: string;
  // A node, not a string: the header is copy, and copy comes from the caller.
  readonly header: ReactNode;
  readonly cell: (row: TRow) => ReactNode;
  readonly align?: "start" | "end";
  // What the column is ordered by. With it, a press on the header sorts the rows.
  readonly sort?: (row: TRow) => string | number | null;
}

export interface DataTableProps<TRow extends TableRow> {
  readonly columns: readonly TableColumn<TRow>[];
  readonly rows: readonly TRow[];
  readonly onRowClick?: (row: TRow) => void;
  readonly caption?: string;
  readonly className?: string;
}

export interface DataTableSkeletonProps {
  readonly rows?: number;
  readonly columns?: number;
}

// Exposed as `DataTable.Skeleton` so a caller reaches for it in the same place. It takes
// a row count, because the pending render has no data to count. Rows are as tall as real ones.
function DataTableSkeleton({ rows = 5, columns = 3 }: DataTableSkeletonProps) {
  return (
    <div
      className="ui-data-table__skeleton ui-late w-full rounded-lg border border-border bg-surface"
      aria-busy="true"
      aria-live="polite"
    >
      <div className="h-10 rounded-t-lg border-border border-b bg-muted" />
      {Array.from({ length: rows }, (_, row) => (
        <div
          className="ui-data-table__skeleton-row flex items-center gap-8 border-border border-b px-4 py-4 last:border-b-0"
          key={row}
        >
          {Array.from({ length: columns }, (_, column) => (
            <span className="ui-data-table__skeleton-cell flex-1" key={column}>
              <Skeleton className={WIDTHS[(row + column) % WIDTHS.length]} />
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}

// Uneven, as text is: equal blocks read as a pattern rather than as a table to come.
const WIDTHS = ["w-3/4", "w-1/2", "w-2/3", "w-2/5"] as const;

// The alignment the column declares, read back from the attribute the cell already carries.
const CELL = "border-border border-b px-4 py-3 text-start data-[align=end]:text-end";

// For a table this component does not render, such as a permission matrix of checkboxes.
export const dataTableClassName = Object.freeze({
  table:
    "ui-data-table w-full border-collapse overflow-hidden rounded-lg border border-border bg-surface text-sm [&_tbody_tr:last-child>*]:border-b-0",
  // Around a table wider than its page: it scrolls by itself, and fades where there is more.
  // Positioned, or the words kept for a screen reader widen the page instead.
  frame:
    "ui-data-table__frame ui-scroll-x relative w-full rounded-lg border border-border bg-surface",
  header: cn(
    CELL,
    "whitespace-nowrap bg-muted font-semibold text-fg-muted text-xs uppercase tracking-[0.02em]",
  ),
  cell: CELL,
});

interface Order {
  readonly key: string;
  readonly down: boolean;
}

function ordered<TRow extends TableRow>(
  rows: readonly TRow[],
  sort: ((row: TRow) => string | number | null) | undefined,
  down: boolean,
): readonly TRow[] {
  if (!sort) return rows;
  const compare = (a: TRow, b: TRow): number => {
    const [left, right] = [sort(a), sort(b)];
    // Nothing goes last whichever way the rest runs.
    if (left === null || right === null) return Number(left === null) - Number(right === null);
    const order =
      typeof left === "number" && typeof right === "number"
        ? left - right
        : String(left).localeCompare(String(right), undefined, { numeric: true });
    return down ? -order : order;
  };
  return rows.toSorted(compare);
}

// Whether the table is wider than its room. Then it scrolls sideways, which is also when its
// header cannot stick to the page.
function useTooWide() {
  const frame = useRef<HTMLDivElement>(null);
  const [tooWide, setTooWide] = useState(false);
  useEffect(() => {
    const element = frame.current;
    const table = element?.firstElementChild;
    if (!element || !table || typeof ResizeObserver === "undefined") return;
    const resized = new ResizeObserver(() =>
      setTooWide(table.scrollWidth > element.clientWidth + 1),
    );
    resized.observe(element);
    resized.observe(table);
    return () => resized.disconnect();
  }, []);
  return { frame, tooWide };
}

function DataTableRoot<TRow extends TableRow>({
  columns,
  rows,
  onRowClick,
  caption,
  className,
}: DataTableProps<TRow>) {
  const [order, setOrder] = useState<Order | null>(null);
  const { frame, tooWide } = useTooWide();
  const sorted = useMemo(
    () => ordered(rows, columns.find((column) => column.key === order?.key)?.sort, !!order?.down),
    [rows, columns, order],
  );
  // Up, then down, then as it came.
  const turn = (key: string) =>
    setOrder((now) =>
      now?.key !== key ? { key, down: false } : now.down ? null : { key, down: true },
    );

  return (
    <div
      ref={frame}
      className={cn(
        "ui-data-table__frame w-full rounded-lg border border-border bg-surface",
        tooWide && "ui-scroll-x",
        className,
      )}
    >
      <table className="ui-data-table w-full border-separate border-spacing-0 text-sm [&_tr:last-child_td]:border-b-0">
        {caption ? <caption className="ui-data-table__caption sr-only">{caption}</caption> : null}
        <thead>
          <tr>
            {columns.map((column) => {
              const way = order?.key === column.key ? (order.down ? "down" : "up") : null;
              return (
                <th
                  key={column.key}
                  scope="col"
                  data-align={column.align ?? "start"}
                  aria-sort={way === null ? undefined : way === "up" ? "ascending" : "descending"}
                  className={cn(
                    dataTableClassName.header,
                    "first:rounded-tl-lg last:rounded-tr-lg",
                    !tooWide && "sticky top-14 z-10 md:top-0",
                  )}
                >
                  {column.sort ? (
                    <button
                      type="button"
                      onClick={() => turn(column.key)}
                      className="ui-data-table__sort group -mx-1.5 inline-flex cursor-pointer items-center gap-1 rounded-sm border-0 bg-transparent px-1.5 py-0.5 text-inherit uppercase tracking-[inherit] hover:text-fg"
                    >
                      {column.header}
                      <Icon
                        name="chevron-down"
                        size={14}
                        className={cn(
                          "transition-[rotate,opacity] duration-(--duration-fast)",
                          way === "up" && "rotate-180",
                          way === null &&
                            "opacity-0 group-hover:opacity-50 group-focus-visible:opacity-50",
                        )}
                      />
                    </button>
                  ) : (
                    column.header
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {sorted.map((row) => (
            <tr
              key={row.id}
              className={
                onRowClick
                  ? "ui-data-table__row--clickable cursor-pointer transition-colors duration-(--duration-fast) hover:bg-muted"
                  : undefined
              }
              // A clickable row is a control: without these three attributes the
              // interaction exists only for a mouse.
              tabIndex={onRowClick ? 0 : undefined}
              role={onRowClick ? "button" : undefined}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              onKeyDown={
                onRowClick
                  ? (event) => {
                      if (event.key !== "Enter" && event.key !== " ") return;
                      if (event.target !== event.currentTarget) return;
                      event.preventDefault();
                      onRowClick(row);
                    }
                  : undefined
              }
            >
              {columns.map((column) => (
                <td key={column.key} data-align={column.align ?? "start"} className={CELL}>
                  {column.cell(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// `Object.assign` rather than a mutation, so the compound type is inferred rather than
// declared twice.
export const DataTable = Object.assign(DataTableRoot, { Skeleton: DataTableSkeleton });
