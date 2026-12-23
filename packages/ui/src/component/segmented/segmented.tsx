import { cn } from "../../class-name/index.js";
import { BaseRadio, BaseRadioGroup } from "../../import.js";
import { useMarker } from "./use-marker.js";

export interface SegmentedOption {
  readonly value: string;
  readonly label: string;
  readonly disabled?: boolean;
}

export interface SegmentedProps {
  // The group's accessible name.
  readonly label: string;
  readonly value: string;
  readonly onValueChange: (value: string) => void;
  readonly options: readonly SegmentedOption[];
  readonly disabled?: boolean;
  readonly className?: string;
}

// One of a few choices, all of them in view. The raised part slides to the one chosen.
export function Segmented({
  label,
  value,
  onValueChange,
  options,
  disabled,
  className,
}: SegmentedProps) {
  const marker = useMarker(value);

  return (
    <BaseRadioGroup
      ref={marker.list}
      data-marked={marker.ready}
      aria-label={label}
      value={value}
      disabled={disabled}
      onValueChange={(next) => {
        if (typeof next === "string") onValueChange(next);
      }}
      className={cn(
        "ui-segmented group/segmented relative isolate inline-flex rounded-md border border-border bg-muted p-0.5",
        className,
      )}
    >
      <span
        aria-hidden="true"
        style={marker.style}
        className="ui-marker inset-y-0.5 -z-10 rounded-[calc(var(--radius-md)-2px)] bg-surface shadow-sm"
      />
      {options.map((option) => (
        <BaseRadio.Root
          key={option.value}
          value={option.value}
          disabled={option.disabled}
          className="ui-segmented__option inline-flex h-(--control-height-sm) flex-1 cursor-pointer items-center justify-center whitespace-nowrap rounded-[calc(var(--radius-md)-2px)] px-3 font-medium text-fg-muted text-sm transition-colors duration-(--duration-fast) hover:text-fg data-checked:text-fg group-data-[marked=false]/segmented:data-checked:bg-surface data-disabled:cursor-not-allowed data-disabled:opacity-50 pointer-coarse:h-11"
        >
          {option.label}
        </BaseRadio.Root>
      ))}
    </BaseRadioGroup>
  );
}
