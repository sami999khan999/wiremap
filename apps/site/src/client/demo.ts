import { find } from "./find.js";
import { setPageBar } from "./scrollbar.js";

// The picture at the top becomes the real map when it is asked for, and only then is the
// code that draws it fetched.
export function serveDemo(): void {
  const stage = find("#demo");
  const deck = find(".deck", stage);
  const still = find(".frame", deck);
  const label = find(".frame-label", still);
  let end: (() => void) | null = null;
  let opening = false;

  const close = (): void => {
    end?.();
    end = null;
    setPageBar(true);
    stage.querySelector(".frame-live")?.remove();
    still.hidden = false;
    stage.classList.remove("is-live");
    find<HTMLButtonElement>(".frame-open", still).focus();
  };
  const open = async (): Promise<void> => {
    stage.scrollIntoView({ block: "start" });
    if (end || opening) return;
    opening = true;
    label.textContent = "Opening the map…";
    try {
      const { openLiveMap } = await import("./live-map.js");
      const live = document.createElement("div");
      live.className = "frame frame-live";
      end = await openLiveMap(live, close);
      setPageBar(false);
      // The map pans with the wheel, which would hold the page. In the page the wheel scrolls;
      // dragging pans, Ctrl and the wheel zoom, and at full size the map has the wheel back.
      live.addEventListener(
        "wheel",
        (event) => {
          const on = event.target instanceof HTMLCanvasElement ? event.target : null;
          if (on && !event.ctrlKey && !event.metaKey && !on.closest(".fixed"))
            event.stopPropagation();
        },
        { capture: true, passive: true },
      );
      // Flat while it is live: the map reads the pointer in plain screen distances.
      stage.classList.add("is-live");
      still.hidden = true;
      still.after(live);
      label.textContent = "Open the live map";
    } catch {
      label.textContent = "The map didn’t load. Try again";
    }
    opening = false;
  };
  for (const button of document.querySelectorAll("[data-demo]"))
    button.addEventListener("click", () => void open());
}
