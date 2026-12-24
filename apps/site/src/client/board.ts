import { CHANGED, reachOf } from "./board-plan.js";
import { find } from "./find.js";

// How long each step of the story stays: the shop, the change, what it reaches.
const STAYS = [2600, 2000, 6500];

// Lights the board: its own story, played by the clock, or the file being pointed at.
export function serveBoard(): void {
  const scene = find(".scene");
  const nodes = [...scene.querySelectorAll<HTMLElement>("[data-node]")];
  const ties = [...scene.querySelectorAll<SVGGElement>(".tie")];
  const feet = [...scene.querySelectorAll<HTMLElement>("[data-foot]")];
  let step = -1;
  let pointed: string | null = null;

  const light = (): void => {
    const file = pointed ?? (step > 0 ? CHANGED : null);
    const reach = file ? reachOf(file) : new Map<string, number>();
    // The story's second step names the file; what it reaches waits for the third.
    const spread = pointed !== null || step > 1;
    scene.classList.toggle("is-spread", file !== null && spread);
    scene.classList.toggle("is-pointed", pointed !== null);
    for (const node of nodes) {
      const distance = reach.get(node.dataset.node ?? "");
      const on = distance === 0 || (spread && distance !== undefined);
      node.classList.toggle("is-on", on);
      node.classList.toggle("is-picked", distance === 0);
      node.style.setProperty("--after", String(distance ?? 0));
    }
    for (const foot of feet) {
      const distance = reach.get(foot.dataset.foot ?? "");
      foot.classList.toggle("is-on", distance === 0 || (spread && distance !== undefined));
      foot.style.setProperty("--after", String(distance ?? 0));
    }
    for (const tie of ties) {
      const to = reach.get(tie.dataset.to ?? "");
      tie.classList.toggle("is-on", spread && to !== undefined);
      tie.style.setProperty("--after", String(to ?? 0));
    }
  };
  const point = (path: string | null): void => {
    if (pointed === path) return;
    pointed = path;
    light();
  };
  for (const node of nodes) {
    const path = node.dataset.node ?? null;
    node.addEventListener("pointerenter", (event) => {
      if (event.pointerType === "mouse") point(path);
    });
    node.addEventListener("pointerleave", () => point(null));
    node.addEventListener("click", () => point(path));
    node.addEventListener("focus", () => {
      if (node.matches(":focus-visible")) point(path);
    });
    node.addEventListener("blur", () => point(null));
  }

  const lines = [...scene.querySelectorAll<HTMLElement>("[data-line]")];
  const show = (next: number): void => {
    step = next;
    for (const [index, line] of lines.entries()) line.classList.toggle("is-on", index === step);
    light();
  };
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    show(2);
    return;
  }

  // The story and the pulses stop while the board is off the screen or being pointed at.
  let timer = 0;
  const play = (): void => {
    timer = window.setTimeout(
      () => {
        if (pointed === null) show((step + 1) % STAYS.length);
        play();
      },
      step < 0 ? 1500 : STAYS[step],
    );
  };
  for (const [index, line] of lines.entries()) line.classList.toggle("is-on", index === 0);
  new IntersectionObserver(([entry]) => {
    const away = !entry?.isIntersecting;
    scene.classList.toggle("is-away", away);
    clearTimeout(timer);
    if (!away) play();
  }).observe(scene);
}
