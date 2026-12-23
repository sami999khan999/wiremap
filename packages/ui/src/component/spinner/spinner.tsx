import { cn } from "../../class-name/index.js";

export interface SpinnerProps {
  readonly size?: number;
  readonly className?: string;
}

// A turning ring in the colour of the text around it. Decoration: whatever it sits in says
// that it is busy.
export function Spinner({ size = 16, className }: SpinnerProps) {
  return (
    <span
      aria-hidden="true"
      style={{ width: size, height: size }}
      className={cn(
        "ui-spinner block animate-spin rounded-full motion-reduce:animate-pulse border-2 border-current border-t-transparent opacity-80",
        className,
      )}
    />
  );
}
