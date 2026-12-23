import { cn } from "../../class-name/index.js";
import { BaseCombobox, BaseSelect, type IconName, type ReactNode } from "../../import.js";
import { usePortalContainer } from "../../theme/index.js";
import { Icon } from "../icon/index.js";
import { inputClassName } from "../input/index.js";

export interface SelectOption {
  readonly value: string;
  readonly label: string;
  readonly description?: string;
  readonly icon?: IconName;
  readonly disabled?: boolean;
}

// `field` sits in a form and looks like `Input`; `menu` is the taller trigger that shows an
// option's icon, for a switcher in a sidebar.
export type SelectVariant = "field" | "menu";

export interface SelectProps {
  // The control's accessible name, spoken before the selected option's label.
  readonly label: string;
  readonly options: readonly SelectOption[];
  // `null` is controlled with nothing chosen; `undefined` leaves the value to the select.
  readonly value?: string | null;
  readonly defaultValue?: string;
  readonly onValueChange?: (value: string) => void;
  // Set, and a hidden input carries the value, so a form reads it like a native select.
  readonly name?: string;
  readonly id?: string;
  readonly required?: boolean;
  readonly disabled?: boolean;
  readonly variant?: SelectVariant;
  // Which side the list opens on. `above` is for a trigger at the foot of a column, where
  // a list opening downwards lands under the fold.
  readonly placement?: "below" | "above";
  readonly className?: string;
  // In a list long enough to have a search: its field's placeholder, and what no match says.
  readonly searchLabel?: string;
  readonly emptyLabel?: string;
  // Written by an enclosing `Field`, which clones them onto its one control.
  readonly "aria-describedby"?: string;
  readonly "aria-invalid"?: true;
  // For a list still loading: `disabled` alone says nothing about why.
  readonly "aria-busy"?: boolean;
}

const TRIGGER: Readonly<Record<SelectVariant, string>> = Object.freeze({
  field: "cursor-pointer items-center gap-2 text-left",
  menu: "flex min-h-(--control-height-lg) w-full cursor-pointer items-center gap-2 rounded-md border border-border bg-surface px-2 py-1 text-left font-medium text-fg text-sm transition-colors duration-(--duration-fast) hover:bg-muted",
});

function content(option: SelectOption, description: boolean): ReactNode {
  return (
    <>
      {option.icon ? (
        <span className="ui-menu__icon inline-flex size-6 shrink-0 items-center justify-center rounded-sm border border-border bg-muted text-primary">
          <Icon name={option.icon} size={16} />
        </span>
      ) : null}
      <span className="ui-menu__text flex min-w-0 flex-col">
        <span className="ui-menu__label ui-cut">{option.label}</span>
        {description && option.description ? (
          <span className="ui-menu__description font-normal text-fg-muted text-xs">
            {option.description}
          </span>
        ) : null}
      </span>
    </>
  );
}

// From this many options on, reading the list takes longer than typing a few letters.
const SEARCHED = 8;

const POPUP =
  "ui-menu__list ui-pop m-0 min-w-(--anchor-width) max-w-[min(28rem,calc(100vw-1rem))] rounded-md border border-border bg-surface text-fg shadow-md outline-none";
const ITEM =
  "ui-menu__option flex cursor-pointer items-center gap-2 rounded-sm p-2 text-fg text-sm outline-none data-disabled:cursor-not-allowed data-highlighted:bg-muted data-disabled:opacity-50 pointer-coarse:min-h-11";

// A select that can show an icon and a second line, which a native `<select>` cannot. Base
// UI owns the listbox: arrow keys, Home and End, typeahead, Escape, and focus back out. A long
// list has a search at its top.
export function Select(props: SelectProps) {
  return props.options.length >= SEARCHED ? (
    <SearchedSelect {...props} />
  ) : (
    <ShortSelect {...props} />
  );
}

function ShortSelect({
  label,
  options,
  value,
  defaultValue,
  onValueChange,
  name,
  id,
  required,
  disabled,
  variant = "field",
  placement = "below",
  className,
  searchLabel: _search,
  emptyLabel: _empty,
  ...association
}: SelectProps) {
  const container = usePortalContainer();
  const labels = Object.fromEntries(options.map((option) => [option.value, option.label]));

  return (
    <BaseSelect.Root
      items={labels}
      value={value}
      defaultValue={defaultValue}
      onValueChange={(next) => {
        if (typeof next === "string") onValueChange?.(next);
      }}
      name={name}
      id={id}
      required={required}
      disabled={disabled}
    >
      <BaseSelect.Trigger
        {...association}
        className={cn(
          "ui-select ui-menu__trigger",
          variant === "field" ? inputClassName("flex") : null,
          TRIGGER[variant],
          className,
        )}
        render={(props, state) => {
          const selected = options.find((option) => option.value === state.value);
          return (
            <button
              {...props}
              type="button"
              aria-label={selected ? `${label}: ${selected.label}` : label}
            />
          );
        }}
      >
        {
          // A row, not the inline span Base UI renders by default, which stacks the icon
          // tile above the label. The switcher shows the second line as the reference does.
        }
        <BaseSelect.Value className="ui-select__value flex min-w-0 items-center gap-2">
          {(current: string | null) => {
            const selected = options.find((option) => option.value === current);
            return selected ? content(selected, variant === "menu") : null;
          }}
        </BaseSelect.Value>
        <BaseSelect.Icon className="ui-menu__chevron ml-auto flex shrink-0 text-fg-muted">
          <Icon name="chevron-up-down" size={16} />
        </BaseSelect.Icon>
      </BaseSelect.Trigger>
      <BaseSelect.Portal container={container}>
        <BaseSelect.Positioner
          side={placement === "above" ? "top" : "bottom"}
          align="start"
          sideOffset={4}
          alignItemWithTrigger={false}
          className="z-50"
        >
          <BaseSelect.Popup
            aria-label={label}
            className={cn(
              POPUP,
              "max-h-[min(20rem,var(--available-height))] overflow-y-auto p-1",
              placement === "above" && "ui-menu__list--above w-max",
            )}
          >
            {options.map((option) => (
              <BaseSelect.Item
                key={option.value}
                value={option.value}
                disabled={option.disabled}
                className={ITEM}
              >
                <BaseSelect.ItemText className="contents">
                  {content(option, true)}
                </BaseSelect.ItemText>
                <BaseSelect.ItemIndicator className="ui-menu__check ml-auto flex shrink-0 text-primary">
                  <Icon name="check" size={16} />
                </BaseSelect.ItemIndicator>
              </BaseSelect.Item>
            ))}
          </BaseSelect.Popup>
        </BaseSelect.Positioner>
      </BaseSelect.Portal>
    </BaseSelect.Root>
  );
}

// The same control with a search in its list. The keys are the same: the arrows move, Enter
// chooses, Escape closes.
function SearchedSelect({
  label,
  options,
  value,
  defaultValue,
  onValueChange,
  name,
  id,
  required,
  disabled,
  variant = "field",
  placement = "below",
  className,
  searchLabel = "Search",
  emptyLabel = "Nothing matches.",
  ...association
}: SelectProps) {
  const container = usePortalContainer();
  const optionOf = (wanted: string | null | undefined) =>
    options.find((option) => option.value === wanted) ?? null;

  return (
    <BaseCombobox.Root
      items={options}
      {...(value === undefined
        ? { defaultValue: optionOf(defaultValue) }
        : { value: optionOf(value) })}
      onValueChange={(next: SelectOption | null) => {
        if (next) onValueChange?.(next.value);
      }}
      itemToStringLabel={(option: SelectOption) => option.label}
      itemToStringValue={(option: SelectOption) => option.value}
      isItemEqualToValue={(option: SelectOption, chosen: SelectOption) =>
        option.value === chosen.value
      }
      name={name}
      required={required}
      disabled={disabled}
      autoHighlight
    >
      {
        // Around the trigger, because a combobox is not named by what is written in it.
      }
      <BaseCombobox.Value>
        {(chosen: SelectOption | null) => (
          <BaseCombobox.Trigger
            {...association}
            aria-label={chosen ? `${label}: ${chosen.label}` : label}
            id={id}
            className={cn(
              "ui-select ui-menu__trigger",
              variant === "field" ? inputClassName("flex") : null,
              TRIGGER[variant],
              className,
            )}
          >
            <span className="ui-select__value flex min-w-0 items-center gap-2">
              {chosen ? content(chosen, variant === "menu") : null}
            </span>
            <BaseCombobox.Icon className="ui-menu__chevron ml-auto flex shrink-0 text-fg-muted">
              <Icon name="chevron-up-down" size={16} />
            </BaseCombobox.Icon>
          </BaseCombobox.Trigger>
        )}
      </BaseCombobox.Value>
      <BaseCombobox.Portal container={container}>
        <BaseCombobox.Positioner
          side={placement === "above" ? "top" : "bottom"}
          align="start"
          sideOffset={4}
          className="z-50"
        >
          <BaseCombobox.Popup
            aria-label={label}
            className={cn(
              POPUP,
              "flex max-h-[min(22rem,var(--available-height))] flex-col",
              placement === "above" && "ui-menu__list--above w-max",
            )}
          >
            <div className="flex items-center gap-2 border-border border-b px-3 text-fg-muted">
              <Icon name="search" size={16} className="shrink-0" />
              <BaseCombobox.Input
                placeholder={searchLabel}
                aria-label={searchLabel}
                className="ui-select__search h-10 min-w-0 flex-1 border-0 bg-transparent p-0 text-fg text-sm outline-none [font-family:inherit] placeholder:text-fg-muted placeholder:opacity-100 focus-visible:shadow-none pointer-coarse:h-11 pointer-coarse:text-base"
              />
            </div>
            <BaseCombobox.Empty className="px-3 py-4 text-center text-fg-muted text-sm empty:hidden">
              {emptyLabel}
            </BaseCombobox.Empty>
            <BaseCombobox.List className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-1 outline-none data-empty:p-0">
              {(option: SelectOption) => (
                <BaseCombobox.Item
                  key={option.value}
                  value={option}
                  disabled={option.disabled}
                  className={ITEM}
                >
                  {content(option, true)}
                  <BaseCombobox.ItemIndicator className="ui-menu__check ml-auto flex shrink-0 text-primary">
                    <Icon name="check" size={16} />
                  </BaseCombobox.ItemIndicator>
                </BaseCombobox.Item>
              )}
            </BaseCombobox.List>
          </BaseCombobox.Popup>
        </BaseCombobox.Positioner>
      </BaseCombobox.Portal>
    </BaseCombobox.Root>
  );
}
