import type { ReactNode } from "../../import.js";

export interface FoldProps {
  readonly open: boolean;
  // For the button's `aria-controls`.
  readonly id?: string;
  readonly children: ReactNode;
}

// A part of the page that opens in place. What is closed is out of the tab order, and stays
// mounted, so nothing typed in it is lost.
export function Fold({ open, id, children }: FoldProps) {
  return (
    <div className="ui-fold" data-open={open} id={id} inert={!open}>
      <div>{children}</div>
    </div>
  );
}
