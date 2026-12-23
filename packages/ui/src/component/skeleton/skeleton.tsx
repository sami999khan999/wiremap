import { cn } from "../../class-name/index.js";

// A grey block where a value will stand. --muted mixed toward --border rather than a grey of its
// own, so it is right in every theme.
export function Skeleton({ className }: { readonly className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "ui-skeleton block h-4 animate-pulse rounded-sm bg-[color-mix(in_oklch,var(--muted)_60%,var(--border))] motion-reduce:animate-none",
        className,
      )}
    />
  );
}
