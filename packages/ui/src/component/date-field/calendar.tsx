import { cn } from "../../class-name/index.js";
import { type KeyboardEvent, useEffect, useMemo, useRef, useState } from "../../import.js";
import { Icon } from "../icon/index.js";
import { CalendarMonth } from "./calendar-month.js";

export interface CalendarProps {
  readonly value: string | null;
  readonly onPick: (day: string) => void;
  readonly min?: string | undefined;
  readonly max?: string | undefined;
  readonly locale: string;
  readonly labels: { readonly previous: string; readonly next: string };
}

const STEP =
  "inline-flex size-9 cursor-pointer items-center justify-center rounded-md border-0 bg-transparent p-0 text-fg-muted hover:bg-muted hover:text-fg pointer-coarse:size-11";

// One month of days. Arrow keys walk them, Page Up and Down change the month, and with Shift
// the year.
export function Calendar({ value, onPick, min, max, locale, labels }: CalendarProps) {
  const today = CalendarMonth.today();
  const [at, setAt] = useState(value ?? (min && min > today ? min : today));
  const grid = useRef<HTMLTableElement>(null);
  // Only once a key has moved it: opening leaves the focus to the popover.
  const moved = useRef(false);
  const firstDay = useMemo(() => CalendarMonth.firstDayOf(locale), [locale]);
  const weeks = useMemo(() => CalendarMonth.weeks(at, firstDay), [at, firstDay]);
  const outside = (day: string) =>
    (min !== undefined && day < min) || (max !== undefined && day > max);

  useEffect(() => {
    if (moved.current) grid.current?.querySelector<HTMLElement>(`[data-day="${at}"]`)?.focus();
  }, [at]);

  const onKeyDown = (event: KeyboardEvent) => {
    const weekday = weeks.flat().findIndex((day) => day.key === at) % 7;
    const months = event.shiftKey ? 12 : 1;
    const next: Readonly<Record<string, () => string>> = {
      ArrowLeft: () => CalendarMonth.plusDays(at, -1),
      ArrowRight: () => CalendarMonth.plusDays(at, 1),
      ArrowUp: () => CalendarMonth.plusDays(at, -7),
      ArrowDown: () => CalendarMonth.plusDays(at, 7),
      Home: () => CalendarMonth.plusDays(at, -weekday),
      End: () => CalendarMonth.plusDays(at, 6 - weekday),
      PageUp: () => CalendarMonth.plusMonths(at, -months),
      PageDown: () => CalendarMonth.plusMonths(at, months),
    };
    const move = next[event.key];
    if (!move) return;
    event.preventDefault();
    moved.current = true;
    setAt(move());
  };
  const turn = (months: number) => {
    moved.current = false;
    setAt(CalendarMonth.plusMonths(at, months));
  };

  return (
    <div className="ui-calendar flex flex-col gap-1">
      <div className="flex items-center">
        <button
          type="button"
          aria-label={labels.previous}
          className={STEP}
          onClick={() => turn(-1)}
        >
          <Icon name="chevron-left" size={16} />
        </button>
        <p aria-live="polite" className="m-0 flex-1 text-center font-medium text-sm">
          {CalendarMonth.format(at, locale, { month: "long", year: "numeric" })}
        </p>
        <button type="button" aria-label={labels.next} className={STEP} onClick={() => turn(1)}>
          <Icon name="chevron-right" size={16} />
        </button>
      </div>
      <table ref={grid} className="ui-calendar__days border-collapse" onKeyDown={onKeyDown}>
        <thead>
          <tr>
            {(weeks[0] ?? []).map((day) => (
              <th
                key={day.key}
                scope="col"
                abbr={CalendarMonth.format(day.key, locale, { weekday: "long" })}
                className="h-8 p-0 text-center font-normal text-fg-muted text-xs"
              >
                {CalendarMonth.format(day.key, locale, { weekday: "short" }).slice(0, 2)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((week) => (
            <tr key={week[0]?.key}>
              {week.map((day) => (
                <td key={day.key} className="p-0 text-center">
                  <button
                    type="button"
                    data-day={day.key}
                    tabIndex={day.key === at ? 0 : -1}
                    disabled={outside(day.key)}
                    aria-pressed={day.key === value}
                    aria-current={day.key === today ? "date" : undefined}
                    aria-label={CalendarMonth.format(day.key, locale, { dateStyle: "full" })}
                    onClick={() => onPick(day.key)}
                    className={cn(
                      "size-9 cursor-pointer rounded-md border border-transparent bg-transparent p-0 text-sm tabular-nums [font-family:inherit] enabled:hover:bg-muted disabled:cursor-not-allowed disabled:opacity-35 aria-pressed:bg-primary aria-pressed:text-primary-fg aria-pressed:hover:bg-primary pointer-coarse:size-11",
                      day.inside ? "text-fg" : "text-fg-muted opacity-60",
                      day.key === today && "border-border font-semibold",
                    )}
                  >
                    {day.day}
                  </button>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
