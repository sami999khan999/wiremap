import type { ReactNode } from "../import.js";

export interface PanelSectionProps {
  readonly title: string;
  readonly count?: number;
  // What the numbers at the end of the rows are.
  readonly unit?: string;
  readonly children: ReactNode;
}

// One part of a side panel under its heading. `PANEL` draws the line between two of them.
export function PanelSection({ title, count, unit, children }: PanelSectionProps) {
  return (
    <section className="flex flex-col gap-2 px-2 py-4">
      <h3 className="m-0 flex items-baseline gap-2 px-2 font-semibold text-sm">
        {title}
        {count === undefined ? null : (
          <span className="font-normal text-fg-muted text-xs tabular-nums">{count}</span>
        )}
        {unit ? <span className="ml-auto font-normal text-fg-muted text-xs">{unit}</span> : null}
      </h3>
      {children}
    </section>
  );
}

// A side panel's sections, a line between each two. One with nothing in it takes no room.
export const PANEL =
  "flex flex-col [&>*:empty]:hidden [&>*+*]:border-0 [&>*+*]:border-border [&>*+*]:border-t [&>*+*]:border-solid";

export interface PanelFactsProps {
  readonly facts: readonly { readonly label: string; readonly value: number }[];
}

// The few numbers a panel opens with, each over what it counts.
export function PanelFacts({ facts }: PanelFactsProps) {
  return (
    <dl className="m-0 flex border border-border bg-bg">
      {facts.map((fact) => (
        <div
          key={fact.label}
          className="flex flex-auto flex-col-reverse whitespace-nowrap gap-0.5 border-border px-3 py-2 [&+div]:border-0 [&+div]:border-l [&+div]:border-solid"
        >
          <dt className="text-fg-muted text-xs">{fact.label}</dt>
          <dd className="m-0 font-semibold text-lg tabular-nums leading-tight">
            {fact.value.toLocaleString("en")}
          </dd>
        </div>
      ))}
    </dl>
  );
}
