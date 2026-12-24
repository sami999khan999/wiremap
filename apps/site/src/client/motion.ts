import { find } from "./find.js";

const clamp = (value: number): number => Math.min(1, Math.max(0, value));
const smooth = (value: number): number => value * value * (3 - 2 * value);

interface Moving {
  readonly set: (value: number) => void;
  // Where the page's scroll says it should be.
  readonly aim: () => number;
  now: number;
}

// Everything that moves with the page, which itself is never held or slowed. Each thing follows its aim a little behind, in one
// loop that stops once all of them have arrived.
export function serveMotion(): void {
  const root = document.documentElement;
  const scene = find(".scene");
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const moving: Moving[] = [];
  const add = (aim: () => number, set: (value: number) => void): void => {
    moving.push({ aim, set, now: Number.NaN });
  };
  const variable = (element: HTMLElement, name: string) => (value: number) =>
    element.style.setProperty(name, value.toFixed(4));

  if (still) {
    for (const each of document.querySelectorAll("[data-seen]")) each.classList.add("is-seen");
    return;
  }
  root.classList.add("moves");

  add(() => clamp(scrollY / innerHeight), variable(find(".hero"), "--gone"));
  for (const each of document.querySelectorAll<HTMLElement>("[data-rise]"))
    add(
      () => {
        const box = each.getBoundingClientRect();
        return smooth(clamp((innerHeight - box.top) / (innerHeight * 0.85)));
      },
      variable(each, "--rise"),
    );
  for (const each of document.querySelectorAll<HTMLElement>("[data-drift]")) {
    const depth = Number(each.dataset.drift);
    const frame = each.parentElement ?? each;
    add(
      () => {
        const box = frame.getBoundingClientRect();
        return ((box.top + box.height / 2 - innerHeight / 2) * depth) / 100;
      },
      (value) => each.style.setProperty("translate", `0 ${(value * 100).toFixed(1)}px`),
    );
  }

  const pointer = { x: 0, y: 0 };
  add(() => pointer.x, variable(scene, "--lean-x"));
  add(() => pointer.y, variable(scene, "--lean-y"));
  if (matchMedia("(hover: hover)").matches)
    addEventListener("pointermove", (event) => {
      pointer.x = (event.clientX / innerWidth) * 2 - 1;
      pointer.y = (event.clientY / innerHeight) * 2 - 1;
      wake();
    });

  let running = false;
  const draw = (): void => {
    let settled = true;
    // Every place is read before anything is written, so the page is measured once a frame.
    const aims = moving.map((each) => each.aim());

    for (const [index, each] of moving.entries()) {
      const aim = aims[index] ?? 0;
      const next = Number.isNaN(each.now) ? aim : each.now + (aim - each.now) * 0.14;
      const done = Math.abs(aim - next) < 0.0006;
      if (!done) settled = false;
      const value = done ? aim : next;
      if (value !== each.now) each.set(value);
      each.now = value;
    }
    if (settled) running = false;
    else requestAnimationFrame(draw);
  };
  const wake = (): void => {
    if (running) return;
    running = true;
    requestAnimationFrame(draw);
  };
  addEventListener("scroll", wake, { passive: true });
  addEventListener("resize", wake);
  wake();

  const seen = new IntersectionObserver(
    (entries) => {
      for (const entry of entries)
        if (entry.isIntersecting) {
          entry.target.classList.add("is-seen");
          seen.unobserve(entry.target);
        }
    },
    { rootMargin: "0px 0px -12% 0px" },
  );
  for (const each of document.querySelectorAll("[data-seen]")) seen.observe(each);

  // A card leans toward the pointer, and its picture stands off it.
  if (matchMedia("(hover: hover)").matches)
    for (const card of document.querySelectorAll<HTMLElement>("[data-lean]")) {
      card.addEventListener("pointermove", (event) => {
        const box = card.getBoundingClientRect();
        card.style.setProperty("--to-x", String((event.clientX - box.left) / box.width - 0.5));
        card.style.setProperty("--to-y", String((event.clientY - box.top) / box.height - 0.5));
      });
      card.addEventListener("pointerleave", () => {
        card.style.setProperty("--to-x", "0");
        card.style.setProperty("--to-y", "0");
      });
    }
}
