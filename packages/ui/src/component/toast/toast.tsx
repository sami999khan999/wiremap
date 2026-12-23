import { cn } from "../../class-name/index.js";
import {
  BaseToast,
  createContext,
  type IconName,
  type ReactNode,
  useContext,
  useMemo,
} from "../../import.js";
import { usePortalContainer } from "../../theme/index.js";
import { Icon } from "../icon/index.js";

export type ToastTone = "neutral" | "success" | "danger";

export interface ToastNotice {
  // What happened, in a few words: "View removed".
  readonly title: string;
  readonly description?: string;
  readonly tone?: ToastTone;
  // One thing to do about it, which is nearly always taking it back.
  readonly action?: { readonly label: string; readonly onAct: () => void };
}

export interface ToastProviderProps {
  readonly children: ReactNode;
  // The region's accessible name, and the name of each notice's close button.
  readonly label: string;
  readonly closeLabel: string;
}

export interface Toasts {
  readonly show: (notice: ToastNotice) => void;
}

const SHOWN_FOR = 5_000;
// Long enough to read it, find the button and press it.
const UNDO_FOR = 9_000;
const ICONS: Readonly<Record<ToastTone, IconName | null>> = Object.freeze({
  neutral: null,
  success: "check",
  danger: "alert",
});

// Without a provider a notice goes nowhere, so a part that shows one can be drawn on its own.
const ToastContext = createContext<Toasts>({ show: () => undefined });

// Short news of what a press did, at the foot of the page. It stays while it is pointed at or
// has focus, and a swipe sends it away.
export function ToastProvider({ children, label, closeLabel }: ToastProviderProps) {
  return (
    <BaseToast.Provider timeout={SHOWN_FOR} limit={3}>
      <ToastBridge>{children}</ToastBridge>
      <ToastList label={label} closeLabel={closeLabel} />
    </BaseToast.Provider>
  );
}

export function useToasts(): Toasts {
  return useContext(ToastContext);
}

function ToastBridge({ children }: { readonly children: ReactNode }) {
  const { add } = BaseToast.useToastManager<{ readonly tone: ToastTone }>();
  const toasts = useMemo<Toasts>(
    () => ({
      show: ({ title, description, tone = "neutral", action }) => {
        add({
          title,
          description,
          timeout: action ? UNDO_FOR : SHOWN_FOR,
          priority: tone === "danger" ? "high" : "low",
          data: { tone },
          ...(action ? { actionProps: { children: action.label, onClick: action.onAct } } : {}),
        });
      },
    }),
    [add],
  );
  return <ToastContext.Provider value={toasts}>{children}</ToastContext.Provider>;
}

function ToastList({ label, closeLabel }: Omit<ToastProviderProps, "children">) {
  const { toasts, close } = BaseToast.useToastManager<{ readonly tone: ToastTone }>();
  const container = usePortalContainer();

  return (
    <BaseToast.Portal container={container}>
      <BaseToast.Viewport
        aria-label={label}
        className="ui-toasts fixed right-4 bottom-4 z-50 w-[min(24rem,calc(100vw-2rem))] outline-none"
      >
        {toasts.map((toast) => {
          const tone = toast.data?.tone ?? "neutral";
          const icon = ICONS[tone];
          return (
            <BaseToast.Root
              key={toast.id}
              toast={toast}
              swipeDirection={["right", "down"]}
              className={cn(
                "ui-toast rounded-lg border border-border bg-surface text-fg shadow-lg",
                tone === "danger" &&
                  "border-[color-mix(in_oklch,var(--danger)_45%,var(--border))] bg-[color-mix(in_oklch,var(--danger)_7%,var(--surface))]",
              )}
            >
              <BaseToast.Content className="flex items-center gap-3 py-2.5 pr-2 pl-4 text-sm">
                {icon ? (
                  <Icon
                    name={icon}
                    size={18}
                    className={cn("shrink-0", tone === "danger" ? "text-danger" : "text-success")}
                  />
                ) : null}
                <div className="min-w-0 flex-1">
                  <BaseToast.Title className="ui-toast__title m-0 font-medium text-sm leading-tight" />
                  <BaseToast.Description className="ui-toast__description m-0 mt-0.5 text-fg-muted text-xs empty:hidden" />
                </div>
                {toast.actionProps ? (
                  <BaseToast.Action
                    className="ui-toast__action h-8 shrink-0 cursor-pointer rounded-md border-0 bg-transparent px-2.5 font-medium text-primary text-sm [font-family:inherit] hover:bg-muted pointer-coarse:h-11"
                    // Its own press comes with `actionProps`; this only sends the notice away.
                    onClick={() => close(toast.id)}
                  />
                ) : null}
                <BaseToast.Close
                  aria-label={closeLabel}
                  className="ui-toast__close inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-md border-0 bg-transparent p-0 text-fg-muted hover:bg-muted hover:text-fg pointer-coarse:size-11"
                >
                  <Icon name="x" size={16} />
                </BaseToast.Close>
              </BaseToast.Content>
            </BaseToast.Root>
          );
        })}
      </BaseToast.Viewport>
    </BaseToast.Portal>
  );
}
