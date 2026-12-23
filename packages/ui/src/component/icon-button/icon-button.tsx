import { cn } from "../../class-name/index.js";
import type { ButtonHTMLAttributes, IconName, Ref } from "../../import.js";
import { Icon } from "../icon/index.js";
import { Tooltip } from "../tooltip/index.js";

export interface IconButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "aria-label" | "children" | "title"> {
  readonly icon: IconName;
  // What it does. It is both the accessible name and the hint on hover and focus.
  readonly label: string;
  readonly size?: "sm" | "md";
  readonly side?: "top" | "bottom" | "left" | "right";
  readonly ref?: Ref<HTMLButtonElement>;
}

// A square button that is only an icon. Its name shows on hover and focus, so nobody has to
// guess what a picture means.
export function IconButton({
  icon,
  label,
  size = "md",
  side = "top",
  className,
  type = "button",
  ...rest
}: IconButtonProps) {
  return (
    <Tooltip label={label} side={side}>
      <button
        type={type}
        aria-label={label}
        className={cn(
          "ui-icon-button inline-flex shrink-0 cursor-pointer items-center justify-center rounded-md border-0 bg-transparent p-0 text-fg-muted transition-[color,background-color,scale] duration-(--duration-fast) enabled:hover:bg-muted enabled:hover:text-fg enabled:active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 aria-pressed:bg-muted aria-pressed:text-fg pointer-coarse:size-11",
          size === "sm" ? "size-8" : "size-(--control-height)",
          className,
        )}
        {...rest}
      >
        <Icon name={icon} size={size === "sm" ? 16 : 20} />
      </button>
    </Tooltip>
  );
}
