import { cn } from "../../class-name/index.js";
import type { ReactNode } from "../../import.js";

export interface PageHeaderProps {
  readonly title: ReactNode;
  readonly description?: ReactNode;
  // The page's main action, on the title's own line where there is room.
  readonly actions?: ReactNode;
  readonly className?: string;
}

// A page's title, one line on what the page is for, and what a reader came to do on it.
export function PageHeader({ title, description, actions, className }: PageHeaderProps) {
  return (
    <header
      className={cn(
        "ui-page-header flex flex-wrap items-end justify-between gap-x-6 gap-y-4",
        className,
      )}
    >
      <div className="flex min-w-0 flex-col gap-1">
        <h1>{title}</h1>
        {description ? <p className="max-w-[62ch] text-fg-muted text-sm">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </header>
  );
}
