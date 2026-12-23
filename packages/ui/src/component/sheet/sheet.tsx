import { cn } from "../../class-name/index.js";
import { BaseDialog, type ReactNode } from "../../import.js";
import { usePortalContainer } from "../../theme/index.js";
import { Icon } from "../icon/index.js";

export interface SheetProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  // Its accessible name, drawn as its heading.
  readonly title: string;
  readonly closeLabel: string;
  readonly children: ReactNode;
  readonly className?: string;
}

// A panel over the page: from the side, and from the bottom edge on a phone. For the details
// of one thing; a question is a `Dialog`.
export function Sheet({ open, onOpenChange, title, closeLabel, children, className }: SheetProps) {
  const container = usePortalContainer();

  return (
    <BaseDialog.Root open={open} onOpenChange={(next) => onOpenChange(next)}>
      <BaseDialog.Portal container={container}>
        <BaseDialog.Backdrop className="ui-sheet__backdrop ui-fade fixed inset-0 z-50 bg-[color-mix(in_oklch,var(--bg)_60%,transparent)]" />
        <BaseDialog.Popup
          className={cn(
            "ui-sheet fixed inset-x-0 bottom-0 z-50 flex max-h-[85dvh] flex-col rounded-t-xl border border-border bg-surface text-fg shadow-lg outline-none sm:inset-y-0 sm:right-0 sm:left-auto sm:max-h-none sm:w-[min(28rem,calc(100vw-3rem))] sm:rounded-none sm:border-y-0 sm:border-r-0",
            className,
          )}
        >
          <header className="flex items-center gap-2 border-border border-b py-2 pr-2 pl-4">
            <BaseDialog.Title className="ui-sheet__title m-0 min-w-0 flex-1 font-semibold text-base text-fg">
              {title}
            </BaseDialog.Title>
            <BaseDialog.Close
              aria-label={closeLabel}
              className="inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-md border-0 bg-transparent p-0 text-fg-muted hover:bg-muted hover:text-fg pointer-coarse:size-11"
            >
              <Icon name="x" size={18} />
            </BaseDialog.Close>
          </header>
          <div className="ui-sheet__body min-h-0 flex-1 overflow-y-auto overscroll-contain">
            {children}
          </div>
        </BaseDialog.Popup>
      </BaseDialog.Portal>
    </BaseDialog.Root>
  );
}
