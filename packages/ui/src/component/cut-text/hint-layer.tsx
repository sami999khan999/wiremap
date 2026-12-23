import { BaseTooltip, useEffect, useState } from "../../import.js";

interface Hint {
  readonly element: Element;
  readonly text: string;
}

const WAIT = 350;

// Shows the whole of a text that is cut off, and the `data-hint` of an element that has one.
// Mounted once for the page: a tooltip on every row of a long list would cost more than the list.
export function HintLayer() {
  const [hint, setHint] = useState<Hint | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let shown: Element | null = null;
    const hide = () => {
      clearTimeout(timer);
      shown = null;
      setOpen(false);
    };
    const show = (target: EventTarget | null, wait: number) => {
      if (!(target instanceof Element)) return;
      // A tip stays while the pointer is on it, so its text can be read to the end.
      if (target.closest(".ui-tooltip")) return;
      const element = target.closest(".ui-cut, [data-hint]") ?? target.querySelector(".ui-cut");
      if (element === shown && element) return;
      hide();
      if (!element) return;
      const given = element.getAttribute("data-hint");
      if (!given && element.scrollWidth <= element.clientWidth + 1) return;
      const text = given ?? element.getAttribute("data-full") ?? element.textContent ?? "";
      if (text === "") return;
      shown = element;
      timer = setTimeout(() => {
        if (!element.isConnected) return;
        setHint({ element, text });
        setOpen(true);
      }, wait);
    };
    const over = (event: PointerEvent) => {
      const target = event.target instanceof Element ? event.target : null;
      if (event.pointerType !== "touch")
        show(target?.closest(".ui-cut, [data-hint], .ui-tooltip") ?? document.body, WAIT);
    };
    const focus = (event: FocusEvent) => {
      if (event.target instanceof Element && event.target.matches(":focus-visible"))
        show(event.target, WAIT);
    };
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape") hide();
    };
    document.addEventListener("pointerover", over);
    document.addEventListener("focusin", focus);
    document.addEventListener("focusout", hide);
    document.addEventListener("pointerdown", hide);
    document.addEventListener("scroll", hide, true);
    document.addEventListener("keydown", key);
    return () => {
      hide();
      document.removeEventListener("pointerover", over);
      document.removeEventListener("focusin", focus);
      document.removeEventListener("focusout", hide);
      document.removeEventListener("pointerdown", hide);
      document.removeEventListener("scroll", hide, true);
      document.removeEventListener("keydown", key);
    };
  }, []);

  return (
    <BaseTooltip.Root open={open}>
      <BaseTooltip.Portal>
        <BaseTooltip.Positioner
          anchor={hint?.element ?? null}
          side="top"
          align="start"
          sideOffset={6}
          className="z-50"
        >
          <BaseTooltip.Popup className="ui-tooltip ui-pop max-w-[min(32rem,calc(100vw-1rem))] rounded-sm border border-border bg-surface px-2 py-1 text-fg text-xs shadow-md [overflow-wrap:anywhere]">
            {hint?.text}
          </BaseTooltip.Popup>
        </BaseTooltip.Positioner>
      </BaseTooltip.Portal>
    </BaseTooltip.Root>
  );
}
