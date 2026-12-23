import type { DiagramSpot } from "./diagram-model.js";
import type { DiagramView } from "./diagram-tiles.js";

export interface DiagramHit extends DiagramSpot {
  // On the arrow that opens the card.
  readonly opener: boolean;
}

// What the hands can do to a diagram. The board answers these; nothing else reaches into it.
export interface DiagramGrip {
  readonly view: DiagramView;
  hit(x: number, y: number): DiagramHit | null;
  hover(hit: DiagramHit | null): void;
  stop(): void;
  slide(view: DiagramView): void;
  pan(x: number, y: number): void;
  zoomBy(factor: number, x?: number, y?: number, still?: boolean): void;
  fit(): void;
  cornerOf(card: number): readonly [x: number, y: number];
  lift(card: number): void;
  drag(card: number, x: number, y: number): void;
  drop(card: number): void;
  click(hit: DiagramHit | null): void;
  open(hit: DiagramHit): void;
  escape(): boolean;
  travel(mapX: number, mapY: number): void;
}

type Spot = readonly [x: number, y: number];

const STEP = 80;
const NUDGE = 4;
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

// Mouse, touch, touchpad and keyboard, as moves of the board.
export class DiagramGestures {
  private readonly offs: (() => void)[] = [];
  private readonly fingers = new Map<number, Spot>();
  private apart = 0;
  private held: {
    readonly hit: DiagramHit | null;
    readonly at: Spot;
    readonly from: Spot;
    moved: boolean;
  } | null = null;

  public constructor(
    private readonly canvas: HTMLCanvasElement,
    map: HTMLCanvasElement,
    private readonly grip: DiagramGrip,
  ) {
    this.on(canvas, "pointerdown", (event) => this.press(event));
    this.on(canvas, "pointermove", (event) => this.move(event));
    this.on(canvas, "pointerup", (event) => this.release(event, true));
    this.on(canvas, "pointercancel", (event) => this.release(event, false));
    this.on(canvas, "pointerleave", () => {
      if (!this.held) grip.hover(null);
    });
    this.on(canvas, "dblclick", (event) => {
      const hit = grip.hit(...this.spot(event, canvas));
      if (hit && !hit.opener) grip.open(hit);
    });
    this.on(canvas, "wheel", (event) => this.wheel(event));
    this.on(canvas, "keydown", (event) => this.key(event));
    this.on(map, "pointerdown", (event) => {
      map.setPointerCapture(event.pointerId);
      grip.travel(...this.spot(event, map));
    });
    this.on(map, "pointermove", (event) => {
      if (event.buttons & 1) grip.travel(...this.spot(event, map));
    });
  }

  public destroy(): void {
    for (const off of this.offs) off();
  }

  private on<K extends keyof HTMLElementEventMap>(
    element: HTMLElement,
    type: K,
    listener: (event: HTMLElementEventMap[K]) => void,
  ): void {
    element.addEventListener(type, listener, { passive: false });
    this.offs.push(() => element.removeEventListener(type, listener));
  }

  private spot(event: MouseEvent, element: HTMLElement): Spot {
    const bounds = element.getBoundingClientRect();
    return [event.clientX - bounds.left, event.clientY - bounds.top];
  }

  private press(event: PointerEvent): void {
    if (event.button > 1) return;
    const at = this.spot(event, this.canvas);
    this.canvas.setPointerCapture(event.pointerId);
    this.fingers.set(event.pointerId, at);
    this.grip.stop();
    if (this.fingers.size === 2) {
      this.apart = this.spread();
      this.held = null;
      return;
    }
    // The middle button always moves the map, whatever is under it.
    const hit = event.button === 1 ? null : this.grip.hit(...at);
    const { view } = this.grip;
    this.held = {
      hit,
      at,
      from: hit ? this.grip.cornerOf(hit.card) : [view.x, view.y],
      moved: false,
    };
  }

  private move(event: PointerEvent): void {
    const at = this.spot(event, this.canvas);
    const before = this.fingers.get(event.pointerId);
    if (this.fingers.size === 2 && before) {
      this.pinch(event.pointerId, before, at);
      return;
    }
    const { held, grip } = this;
    if (!held) {
      const hit = grip.hit(...at);
      grip.hover(hit);
      this.canvas.style.cursor = hit ? "pointer" : "";
      return;
    }
    const across = at[0] - held.at[0];
    const down = at[1] - held.at[1];
    if (!held.moved && Math.hypot(across, down) < NUDGE) return;
    if (!held.moved && held.hit) grip.lift(held.hit.card);
    held.moved = true;
    this.canvas.style.cursor = "grabbing";
    const { k } = grip.view;
    if (held.hit) grip.drag(held.hit.card, held.from[0] + across / k, held.from[1] + down / k);
    else grip.slide({ k, x: held.from[0] + across, y: held.from[1] + down });
  }

  private pinch(id: number, before: Spot, at: Spot): void {
    this.fingers.set(id, at);
    const now = this.spread();
    const [a, b] = [...this.fingers.values()] as [Spot, Spot];
    this.grip.pan((at[0] - before[0]) / 2, (at[1] - before[1]) / 2);
    if (this.apart > 0)
      this.grip.zoomBy(now / this.apart, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, true);
    this.apart = now;
  }

  private spread(): number {
    const [a, b] = [...this.fingers.values()];
    return a && b ? Math.hypot(a[0] - b[0], a[1] - b[1]) : 0;
  }

  private release(event: PointerEvent, finished: boolean): void {
    this.fingers.delete(event.pointerId);
    this.apart = 0;
    const { held, grip } = this;
    this.held = null;
    this.canvas.style.cursor = held?.hit ? "pointer" : "";
    if (!held) return;
    if (held.moved) {
      if (held.hit) grip.drop(held.hit.card);
    } else if (finished) {
      if (held.hit?.opener) grip.open(held.hit);
      else grip.click(held.hit);
    }
    if (event.pointerType !== "mouse") grip.hover(null);
  }

  private wheel(event: WheelEvent): void {
    event.preventDefault();
    const unit = event.deltaMode === 1 ? 16 : 1;
    const down = event.deltaY * unit;
    // A pinch on a touchpad comes as a wheel with Ctrl, in small steps.
    if (event.ctrlKey || event.metaKey) {
      const pace = Math.abs(event.deltaY) < 40 ? 0.01 : 0.0025;
      const factor = Math.exp(-clamp(down, -120, 120) * pace);
      this.grip.zoomBy(factor, ...this.spot(event, this.canvas), true);
      return;
    }
    const sideways = event.shiftKey && event.deltaX === 0;
    this.grip.pan(-(sideways ? down : event.deltaX * unit), sideways ? 0 : -down);
  }

  private key(event: KeyboardEvent): void {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const { grip } = this;
    const moves: Readonly<Record<string, () => void>> = {
      ArrowLeft: () => grip.pan(STEP, 0),
      ArrowRight: () => grip.pan(-STEP, 0),
      ArrowUp: () => grip.pan(0, STEP),
      ArrowDown: () => grip.pan(0, -STEP),
      "+": () => grip.zoomBy(1.3),
      "=": () => grip.zoomBy(1.3),
      "-": () => grip.zoomBy(1 / 1.3),
      "0": () => grip.fit(),
    };
    const move = moves[event.key];
    if (move) move();
    else if (event.key !== "Escape" || !grip.escape()) return;
    event.preventDefault();
  }
}
