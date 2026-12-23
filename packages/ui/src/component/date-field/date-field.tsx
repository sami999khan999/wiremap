import { cn } from "../../class-name/index.js";
import { BasePopover, useEffect, useState } from "../../import.js";
import { usePortalContainer } from "../../theme/index.js";
import { Icon } from "../icon/index.js";
import { inputClassName } from "../input/index.js";
import { Calendar } from "./calendar.js";
import { CalendarMonth } from "./calendar-month.js";

export interface DateFieldLabels {
  // Shown while no day is chosen.
  readonly placeholder: string;
  readonly today: string;
  readonly tomorrow: string;
  readonly nextWeek: string;
  readonly clear: string;
  readonly previous: string;
  readonly next: string;
}

export interface DateFieldProps {
  // The control's accessible name, spoken before the day.
  readonly label: string;
  readonly labels: DateFieldLabels;
  // `2026-12-24`, or empty for no day.
  readonly value: string;
  readonly onValueChange: (value: string) => void;
  readonly id?: string;
  readonly min?: string;
  readonly max?: string;
  // A day must be set, so there is no way to clear it.
  readonly required?: boolean;
  readonly disabled?: boolean;
  readonly className?: string;
  // Written by an enclosing `Field`, which clones them onto its one control.
  readonly "aria-describedby"?: string;
  readonly "aria-invalid"?: true;
}

// A day, picked from a calendar that looks like the rest of the system. The value is written
// year first, as every date in the app is.
export function DateField({
  label,
  labels,
  value,
  onValueChange,
  id,
  min,
  max,
  required = false,
  disabled,
  className,
  ...association
}: DateFieldProps) {
  const container = usePortalContainer();
  const [open, setOpen] = useState(false);
  const [locale, setLocale] = useState("en");
  const chosen = CalendarMonth.isDay(value) ? value : null;
  useEffect(() => setLocale(document.documentElement.lang || "en"), []);

  const pick = (day: string) => {
    onValueChange(day);
    setOpen(false);
  };
  const today = CalendarMonth.today();
  const soon = [
    { label: labels.today, day: today },
    { label: labels.tomorrow, day: CalendarMonth.plusDays(today, 1) },
    { label: labels.nextWeek, day: CalendarMonth.plusDays(today, 7) },
  ].filter(({ day }) => (!min || day >= min) && (!max || day <= max));

  return (
    <BasePopover.Root open={open} onOpenChange={(next) => setOpen(next)}>
      <BasePopover.Trigger
        {...association}
        id={id}
        disabled={disabled}
        aria-label={`${label}: ${chosen ?? labels.placeholder}`}
        className={cn(
          "ui-date-field",
          inputClassName("flex cursor-pointer items-center gap-2 text-left"),
          className,
        )}
      >
        <Icon name="calendar" size={16} className="shrink-0 text-fg-muted" />
        <span className={cn("flex-1 tabular-nums", chosen ? "text-fg" : "text-fg-muted")}>
          {chosen ?? labels.placeholder}
        </span>
      </BasePopover.Trigger>
      <BasePopover.Portal container={container}>
        <BasePopover.Positioner side="bottom" align="start" sideOffset={6} className="z-50">
          <BasePopover.Popup
            aria-label={label}
            className="ui-date-field__panel ui-pop rounded-lg border border-border bg-surface p-3 text-fg shadow-lg outline-none"
          >
            {soon.length > 0 ? (
              <div className="mb-2 flex gap-1 border-border border-b pb-2">
                {soon.map((each) => (
                  <button
                    key={each.label}
                    type="button"
                    onClick={() => pick(each.day)}
                    className="h-8 flex-1 cursor-pointer whitespace-nowrap rounded-md border-0 bg-muted px-2 text-fg text-xs [font-family:inherit] hover:bg-[color-mix(in_oklch,var(--muted)_80%,var(--fg)_8%)] pointer-coarse:h-11"
                  >
                    {each.label}
                  </button>
                ))}
              </div>
            ) : null}
            <Calendar
              value={chosen}
              onPick={pick}
              min={min}
              max={max}
              locale={locale}
              labels={labels}
            />
            {chosen && !required ? (
              <button
                type="button"
                onClick={() => pick("")}
                className="mt-1 h-9 w-full cursor-pointer rounded-md border-0 bg-transparent text-fg-muted text-sm [font-family:inherit] hover:bg-muted hover:text-fg pointer-coarse:h-11"
              >
                {labels.clear}
              </button>
            ) : null}
          </BasePopover.Popup>
        </BasePopover.Positioner>
      </BasePopover.Portal>
    </BasePopover.Root>
  );
}
