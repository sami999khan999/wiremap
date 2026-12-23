import { cn } from "../../class-name/index.js";
import type { ButtonHTMLAttributes, ReactNode, Ref } from "../../import.js";
import { Spinner } from "../spinner/index.js";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  readonly variant?: ButtonVariant;
  readonly ref?: Ref<HTMLButtonElement>;
  // The press is being carried out: a spinner takes the label's place, the width stays, and
  // further presses do nothing.
  readonly pending?: boolean;
  readonly children: ReactNode;
}

const BASE =
  "inline-flex h-(--control-height) cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md border border-transparent px-4 [font-family:inherit] font-medium text-sm leading-tight transition-[color,background-color,border-color,scale] duration-(--duration-fast) enabled:active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50 pointer-coarse:min-h-11";

// Hover and active are mixed from the role colour, not named: twelve names is the contract.
// --danger ships a verified foreground (4.62:1 light, 5.32:1 dark); --success and --warning do not.
const VARIANT: Readonly<Record<ButtonVariant, string>> = Object.freeze({
  primary:
    "bg-primary text-primary-fg shadow-sm enabled:hover:bg-[color-mix(in_oklch,var(--primary)_88%,var(--fg))] enabled:active:bg-[color-mix(in_oklch,var(--primary)_78%,var(--fg))]",
  secondary:
    "border-[color-mix(in_oklch,var(--border)_78%,var(--fg))] bg-surface text-fg shadow-sm enabled:hover:bg-muted",
  ghost: "bg-transparent text-fg enabled:hover:bg-muted",
  danger:
    "bg-danger text-primary-fg enabled:hover:bg-[color-mix(in_oklch,var(--danger)_88%,var(--fg))]",
});

// For an element that must look like a button and cannot be one: a router link, or the
// label that opens a file picker.
export function buttonClassName(variant: ButtonVariant = "primary", className?: string): string {
  return cn("ui-button no-underline", `ui-button--${variant}`, BASE, VARIANT[variant], className);
}

// An unset `type` inside a form is `submit`, so every icon button would submit it.
// Defaulted here rather than remembered at each call site.
export function Button({
  variant = "primary",
  type = "button",
  pending = false,
  className,
  onClick,
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      aria-busy={pending || undefined}
      className={buttonClassName(variant, cn(pending && "relative cursor-progress", className))}
      // Not `disabled`: that would throw the keyboard's focus back to the top of the page.
      onClick={(event) => {
        if (pending) event.preventDefault();
        else onClick?.(event);
      }}
      {...rest}
    >
      {pending ? (
        <>
          <span className="contents [&>*]:invisible">
            <span className="inline-flex items-center gap-2">{children}</span>
          </span>
          <Spinner className="absolute inset-0 m-auto" />
        </>
      ) : (
        children
      )}
    </button>
  );
}
