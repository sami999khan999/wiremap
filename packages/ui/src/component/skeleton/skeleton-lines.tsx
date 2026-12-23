import { cn } from "../../class-name/index.js";
import { Skeleton } from "./skeleton.js";

export interface SkeletonLinesProps {
  readonly rows?: number;
  // What a screen reader is told is loading.
  readonly label: string;
  readonly className?: string;
}

const WIDTHS = ["w-2/3", "w-1/2", "w-3/5", "w-2/5"] as const;

// Where a list will be: rows of two lines, taking their room at once and showing themselves
// only if the wait goes on.
export function SkeletonLines({ rows = 3, label, className }: SkeletonLinesProps) {
  return (
    <div
      role="status"
      aria-label={label}
      className={cn("ui-late flex w-full flex-col gap-5 py-1", className)}
    >
      {Array.from({ length: rows }, (_, row) => (
        <div key={row} className="flex flex-col gap-2">
          <Skeleton className={cn("h-4", WIDTHS[row % WIDTHS.length])} />
          <Skeleton className="h-3 w-1/4" />
        </div>
      ))}
    </div>
  );
}
