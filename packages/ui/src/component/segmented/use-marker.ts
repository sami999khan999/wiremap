import {
  type CSSProperties,
  type RefObject,
  useLayoutEffect,
  useRef,
  useState,
} from "../../import.js";

export interface Marker {
  readonly list: RefObject<HTMLDivElement | null>;
  readonly style: CSSProperties;
  // False until the chosen one is measured, so it can be marked in place until then.
  readonly ready: boolean;
}

// Measures the chosen option, for the part that slides to it. Before it is measured there is
// nothing to show, so the first one appears in place rather than sliding in from the edge.
export function useMarker(value: string, chosen = "[data-checked]"): Marker {
  const list = useRef<HTMLDivElement>(null);
  const [place, setPlace] = useState<{ readonly left: number; readonly width: number } | null>(
    null,
  );

  useLayoutEffect(() => {
    const element = list.current;
    if (!element) return;
    const measure = () => {
      const found = element.querySelector<HTMLElement>(chosen);
      setPlace(found ? { left: found.offsetLeft, width: found.offsetWidth } : null);
    };
    measure();
    const resized = new ResizeObserver(measure);
    resized.observe(element);
    return () => resized.disconnect();
  }, [value, chosen]);

  return {
    list,
    ready: place !== null,
    style: place
      ? ({
          "--active-tab-left": `${place.left}px`,
          "--active-tab-width": `${place.width}px`,
        } as CSSProperties)
      : { visibility: "hidden" },
  };
}
