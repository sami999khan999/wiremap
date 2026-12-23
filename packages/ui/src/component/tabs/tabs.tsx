import { cn } from "../../class-name/index.js";
import { BaseTabs, type ReactNode } from "../../import.js";

export interface TabItem {
  readonly value: string;
  readonly label: string;
}

export interface TabsProps {
  // The tab list's accessible name.
  readonly label: string;
  readonly value: string;
  readonly onValueChange: (value: string) => void;
  readonly items: readonly TabItem[];
  // The open tab's content. One render function, so a closed tab mounts nothing.
  readonly children: (value: string) => ReactNode;
  readonly className?: string;
}

// Not `ui-tabs`: that is the name Markdown writes, and its styles would apply here too.
// A segmented tab list over one panel, on Base UI: arrow keys move, Home and End jump.
// The marker behind the chosen tab is --muted, like `ThemeToggle`: navigation chrome, not an action.
export function Tabs({ label, value, onValueChange, items, children, className }: TabsProps) {
  return (
    <BaseTabs.Root
      value={value}
      onValueChange={(next) => {
        if (typeof next === "string") onValueChange(next);
      }}
      className={cn("ui-tabset flex min-h-0 flex-col", className)}
    >
      <BaseTabs.List
        aria-label={label}
        className="ui-tabset__list relative isolate grid shrink-0 auto-cols-auto grid-flow-col gap-1 rounded-md border border-border bg-surface p-1"
      >
        {items.map((item) => (
          <BaseTabs.Tab
            key={item.value}
            value={item.value}
            className="ui-tabset__tab h-(--control-height-sm) cursor-pointer rounded-sm border-0 bg-transparent px-3 text-sm text-fg-muted transition-colors duration-(--duration-fast) hover:text-fg data-active:font-medium data-active:text-fg pointer-coarse:h-11"
          >
            {item.label}
          </BaseTabs.Tab>
        ))}
        <BaseTabs.Indicator className="ui-marker inset-y-1 -z-10 rounded-sm bg-muted" />
      </BaseTabs.List>
      <BaseTabs.Panel value={value} className="ui-tabset__panel min-h-0 flex-1 outline-none">
        {children(value)}
      </BaseTabs.Panel>
    </BaseTabs.Root>
  );
}
