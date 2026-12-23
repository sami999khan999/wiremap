import { cn } from "../../class-name/index.js";
import type { ReactNode } from "../../import.js";

export interface CutTextProps {
  readonly children: ReactNode;
  readonly className?: string;
  // What the hint says when it is more than the text: the whole path behind a file's name.
  readonly full?: string;
}

// One line that fades out where its room ends. `HintLayer` shows the whole of it on hover
// and focus, and only while it is really cut.
export function CutText({ children, className, full }: CutTextProps) {
  return (
    <span className={cn("ui-cut", className)} data-full={full}>
      {children}
    </span>
  );
}
