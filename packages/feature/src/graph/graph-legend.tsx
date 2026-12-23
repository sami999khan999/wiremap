import { useMessages } from "../i18n/index.js";
import { Icon, Popover } from "../import.js";

const LINES = [
  { key: "graph.legend.import", className: "border-fg-muted" },
  { key: "graph.legend.inject", className: "border-warning" },
  { key: "graph.legend.api", className: "border-primary" },
  { key: "graph.legend.uncertain", className: "border-fg-muted border-dashed" },
] as const;

const KEYS = [
  { keys: ["←", "↑", "→", "↓"], key: "graph.legend.move" },
  { keys: ["+", "−", "0"], key: "graph.legend.zoom" },
  { keys: ["Enter"], key: "graph.legend.open" },
  { keys: ["Esc"], key: "graph.legend.clear" },
] as const;

// What the lines mean and what the keys do, one press away from the map.
export function GraphLegend() {
  const { t } = useMessages("graph");
  return (
    <Popover
      label={t("graph.legend")}
      trigger={<Icon name="info" size={16} />}
      variant="ghost"
      align="end"
      triggerClassName="size-8 p-0 text-fg-muted hover:text-fg pointer-coarse:size-11"
    >
      <div className="flex w-72 flex-col gap-4 p-4 text-sm">
        <section className="flex flex-col gap-2">
          <h3 className="m-0 font-semibold text-sm">{t("graph.legend.lines")}</h3>
          <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
            {LINES.map((line) => (
              <li key={line.key} className="flex items-center gap-3">
                <span
                  aria-hidden="true"
                  className={`w-8 shrink-0 border-0 border-t-2 border-solid ${line.className}`}
                />
                {t(line.key)}
              </li>
            ))}
          </ul>
          <p className="m-0 text-fg-muted text-xs">{t("graph.legend.direction")}</p>
        </section>
        <section className="flex flex-col gap-2">
          <h3 className="m-0 font-semibold text-sm">{t("graph.legend.keys")}</h3>
          <dl className="m-0 grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-1.5">
            {KEYS.map((row) => (
              <div key={row.key} className="contents">
                <dt className="flex gap-1">
                  {row.keys.map((each) => (
                    <kbd
                      key={each}
                      className="min-w-5 rounded-sm border border-border bg-muted px-1 text-center font-sans text-xs leading-5"
                    >
                      {each}
                    </kbd>
                  ))}
                </dt>
                <dd className="m-0 text-fg-muted">{t(row.key)}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </Popover>
  );
}
