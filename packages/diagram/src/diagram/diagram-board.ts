import { DiagramEmphasis } from "./diagram-emphasis.js";
import { DiagramGestures, type DiagramGrip, type DiagramHit } from "./diagram-gestures.js";
import { DiagramMinimap } from "./diagram-minimap.js";
import {
  Diagram,
  type DiagramModel,
  type DiagramPlaces,
  type DiagramSpot,
  type DiagramTie,
} from "./diagram-model.js";
import type { DiagramColors, DiagramPiece } from "./diagram-painter.js";
import { DiagramPainter } from "./diagram-painter.js";
import { DiagramPalette } from "./diagram-palette.js";
import { DiagramPath } from "./diagram-path.js";
import {
  type DiagramBox,
  type DiagramFrame,
  type DiagramPicture,
  DiagramTiles,
  type DiagramView,
} from "./diagram-tiles.js";
import type { DiagramReply, DiagramRequest } from "./diagram-worker.js";

export interface DiagramBoardHooks {
  // A card or a row was clicked; null for the page around them.
  pick(id: string | null): void;
  // A card's arrow, or a double click on it.
  open(id: string): void;
  moved(places: DiagramPlaces): void;
  viewed(view: DiagramView): void;
  // What was asked for is on screen.
  ready(): void;
}

type Answer = (reply: DiagramReply) => void;

const LEAST = 0.03;
const MOST = 2.5;
// Under this a card's name is too small to read, so pointing at one shows it large.
const NAMED = 0.3;
const FLIGHT = 280;
const REST = 120;
const FULL = 1600;
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

// The diagram on one canvas, the way a street map works. Nothing is painted on the page's
// thread: see docs/reference/board.md for how a frame is made and what keeps it from flickering.
export class DiagramBoard implements DiagramGrip {
  private model: DiagramModel = Diagram.EMPTY;
  private emphasis = DiagramEmphasis.none(Diagram.EMPTY);
  private xs = new Float64Array(0);
  private ys = new Float64Array(0);
  private box: DiagramBox = { x: 0, y: 0, width: 1, height: 1 };
  private colors: DiagramColors;
  private current: DiagramView = { x: 0, y: 0, k: 1 };
  private flight: {
    readonly from: DiagramView;
    readonly to: DiagramView;
    readonly start: number;
  } | null = null;

  private readonly context: CanvasRenderingContext2D;
  private readonly tiles: DiagramTiles;
  private readonly minimap: DiagramMinimap;
  private readonly gestures: DiagramGestures;
  private readonly watchers: { disconnect(): void }[];
  private readonly answers = new Map<number, Answer>();
  private asks = 0;

  // Goes up when what the tiles show changes; `told` is what the worker last heard.
  private version = 0;
  private told = 0;
  private sent: DiagramModel | null = null;
  // Exactly what is on screen, painted once it is still, and the view it was asked for.
  private still: {
    readonly image: ImageBitmap;
    readonly view: DiagramView;
    version: number;
  } | null = null;
  private stillAsked = "";
  // The whole diagram, small: what shows where no tile has come yet.
  private whole: DiagramPicture | null = null;
  // Another diagram was given: the last picture stays until this one's is painted.
  private waiting = true;
  // Everything is in view because that was asked for, and nobody moved since.
  private fitted = false;

  private pointed: DiagramHit | null = null;
  private held = -1;
  private heldImage: ImageBitmap | null = null;
  // The card just let go of, drawn by the page until the tiles have it.
  private landing: { readonly card: number; readonly version: number } | null = null;
  // What came while a card was dragged.
  private late: Parameters<DiagramBoard["update"]> | null = null;

  private width = 0;
  private height = 0;
  private ratio = 1;
  private frame = 0;
  private resting: ReturnType<typeof setTimeout> | undefined;
  private over = false;

  public constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly map: HTMLCanvasElement,
    private readonly worker: Worker,
    private readonly hooks: DiagramBoardHooks,
  ) {
    const context = canvas.getContext("2d", { alpha: false });
    if (!context) throw new Error("This browser cannot draw on a canvas.");
    this.context = context;
    this.colors = DiagramPalette.read(canvas);
    this.minimap = new DiagramMinimap(map);
    this.tiles = new DiagramTiles(
      (piece) => this.paint(piece),
      () => this.next(),
    );
    worker.onmessage = (event: MessageEvent<DiagramReply>) => this.answer(event.data);
    const size = new ResizeObserver(() => this.resize());
    size.observe(canvas);
    // The theme, the mode and the font are attributes of <html>.
    const theme = new MutationObserver(() => this.recolor());
    theme.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme", "data-mode", "style", "class"],
    });
    this.watchers = [size, theme];
    this.gestures = new DiagramGestures(canvas, map, this);
    this.resize();
  }

  public get view(): DiagramView {
    return this.current;
  }

  public destroy(): void {
    this.over = true;
    cancelAnimationFrame(this.frame);
    clearTimeout(this.resting);
    this.gestures.destroy();
    for (const watcher of this.watchers) watcher.disconnect();
    this.worker.terminate();
    this.tiles.clear(this.version);
    this.whole?.image.close();
    this.still?.image.close();
    this.heldImage?.close();
  }

  public async arrange(model: DiagramModel): Promise<DiagramPlaces> {
    const reply = await this.ask((id) => ({ type: "arrange", id, model }));
    return reply.places ?? {};
  }

  // Another diagram.
  public show(model: DiagramModel, places: DiagramPlaces): void {
    this.place(model, places);
    this.emphasis = DiagramEmphasis.none(model);
    this.pointed = this.landing = null;
    this.held = -1;
    this.waiting = true;
    this.still?.image.close();
    this.whole?.image.close();
    this.still = this.whole = null;
    this.stillAsked = "";
    this.changed();
    this.tiles.clear(this.version);
  }

  // The same diagram, changed: the view and everything in it stay where they are.
  public update(model: DiagramModel, places: DiagramPlaces, emphasis: DiagramEmphasis): void {
    if (this.held >= 0) {
      this.late = [model, places, emphasis];
      return;
    }
    if (model !== this.model) this.pointed = this.landing = null;
    this.emphasis = emphasis;
    this.place(model, places);
    this.changed();
  }

  public emphasize(emphasis: DiagramEmphasis): void {
    this.emphasis = emphasis;
    this.changed();
  }

  public fit(still = false): void {
    this.go(this.viewOf(this.box, 1.05), still);
    this.fitted = true;
  }

  // A card or a row in the middle, large enough to read, with what it is tied to around it.
  public focus(id: string): void {
    const spot = this.model.spots.get(id);
    const card = this.model.cards[spot?.card ?? -1];
    if (!spot || !card) return;
    const k = clamp(Math.max(this.current.k, 0.8), 0.8, 1.2);
    const tall = card.height * k > this.height - 96;
    const down = spot.row >= 0 && tall ? Diagram.anchorOf(spot.row) : card.height / 2;
    const y = Math.max(tall && spot.row < 0 ? 0 : -Infinity, this.height / 2 - down * k);
    this.go({
      k,
      x: this.width / 2 - ((this.xs[spot.card] ?? 0) + Diagram.WIDTH / 2) * k,
      y: (tall && spot.row < 0 ? Math.max(48, y) : y) - (this.ys[spot.card] ?? 0) * k,
    });
  }

  public go(to: DiagramView, still = false): void {
    this.fitted = false;
    if (still || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      this.flight = null;
      this.current = to;
    } else {
      this.flight = { from: this.current, to, start: performance.now() };
    }
    this.stir();
    this.hooks.viewed(to);
  }

  public hit(x: number, y: number): DiagramHit | null {
    const { k } = this.current;
    const left = (x - this.current.x) / k;
    const top = (y - this.current.y) / k;
    for (let card = this.model.cards.length - 1; card >= 0; card -= 1) {
      const across = left - (this.xs[card] ?? 0);
      const down = top - (this.ys[card] ?? 0);
      const height = this.model.cards[card]?.height ?? 0;
      if (across < 0 || across > Diagram.WIDTH || down < 0 || down > height) continue;
      const row = Math.floor((down - Diagram.HEAD) / Diagram.ROW);
      const rows = this.model.cards[card]?.rows.length ?? 0;
      const opener = k > 0.4 && down < 42 && across > Diagram.WIDTH - 44;
      return { card, row: down >= Diagram.HEAD && row < rows ? row : -1, opener };
    }
    return null;
  }

  public hover(hit: DiagramHit | null): void {
    if (hit?.card === this.pointed?.card && hit?.row === this.pointed?.row) return;
    this.pointed = hit;
    this.next();
  }

  public stop(): void {
    this.flight = null;
  }

  public slide(view: DiagramView): void {
    this.fitted = false;
    this.current = view;
    this.stir();
    this.hooks.viewed(view);
  }

  public pan(x: number, y: number): void {
    const { k } = this.current;
    this.go({ k, x: this.current.x + x, y: this.current.y + y }, true);
  }

  public zoomBy(factor: number, x = this.width / 2, y = this.height / 2, still = false): void {
    const from = this.flight?.to ?? this.current;
    const k = clamp(from.k * factor, LEAST, MOST);
    const ratio = k / from.k;
    this.go({ k, x: x - (x - from.x) * ratio, y: y - (y - from.y) * ratio }, still);
  }

  public cornerOf(card: number): readonly [x: number, y: number] {
    return [this.xs[card] ?? 0, this.ys[card] ?? 0];
  }

  // Its picture first, while the worker still draws it; then the tiles without it.
  public lift(card: number): void {
    const [x, y] = this.cornerOf(card);
    const scale = clamp(this.current.k * this.ratio, 0.12, 2);
    this.held = card;
    this.landing = null;
    this.heldImage?.close();
    this.heldImage = null;
    const width = Math.max(1, Math.round(Diagram.WIDTH * scale));
    const tall = this.model.cards[card]?.height ?? Diagram.HEAD;
    const height = Math.max(1, Math.round(tall * scale));
    void this.paint({ x, y, scale, width, height, detail: DiagramTiles.detailOf(scale) }).then(
      (image) => {
        this.heldImage = image ?? null;
        this.next();
      },
    );
    this.changed();
  }

  public drag(card: number, x: number, y: number): void {
    this.xs[card] = x;
    this.ys[card] = y;
    this.stir();
  }

  public drop(card: number): void {
    this.held = -1;
    this.measure();
    this.landing = { card, version: this.version + 1 };
    this.changed();
    this.hooks.moved(
      Object.fromEntries(
        this.model.cards.map((each, index) => [
          each.id,
          [Math.round(this.xs[index] ?? 0), Math.round(this.ys[index] ?? 0)] as const,
        ]),
      ),
    );
    const waited = this.late;
    this.late = null;
    if (waited) this.update(...waited);
  }

  public click(hit: DiagramHit | null): void {
    const card = this.model.cards[hit?.card ?? -1];
    this.hooks.pick(card?.rows[hit?.row ?? -1]?.id ?? card?.id ?? null);
  }

  public open(hit: DiagramHit): void {
    const card = this.model.cards[hit.card];
    if (card) this.hooks.open(card.id);
  }

  public escape(): boolean {
    if (!this.emphasis.focused) return false;
    this.hooks.pick(null);
    return true;
  }

  public travel(mapX: number, mapY: number): void {
    const [x, y] = this.minimap.pointAt(mapX, mapY, this.box);
    const { k } = this.current;
    this.go({ k, x: this.width / 2 - x * k, y: this.height / 2 - y * k }, true);
  }

  private place(model: DiagramModel, places: DiagramPlaces): void {
    this.model = model;
    this.xs = Float64Array.from(model.cards, (card) => places[card.id]?.[0] ?? 0);
    this.ys = Float64Array.from(model.cards, (card) => places[card.id]?.[1] ?? 0);
    this.measure();
  }

  private measure(): void {
    let [left, top] = [Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY];
    let [right, bottom] = [Number.NEGATIVE_INFINITY, Number.NEGATIVE_INFINITY];
    this.model.cards.forEach((card, index) => {
      const [x, y] = this.cornerOf(index);
      left = Math.min(left, x);
      top = Math.min(top, y);
      right = Math.max(right, x + Diagram.WIDTH);
      bottom = Math.max(bottom, y + card.height);
    });
    this.box =
      this.model.cards.length === 0
        ? { x: 0, y: 0, width: 1, height: 1 }
        : { x: left, y: top, width: right - left, height: bottom - top };
    this.minimap.forget();
  }

  private viewOf(box: DiagramBox, most: number): DiagramView {
    const pad = Math.min(48, this.width * 0.06);
    const k = clamp(
      Math.min((this.width - pad * 2) / box.width, (this.height - pad * 2) / box.height),
      LEAST,
      most,
    );
    return {
      k,
      x: this.width / 2 - (box.x + box.width / 2) * k,
      y: this.height / 2 - (box.y + box.height / 2) * k,
    };
  }

  private showsAll(view: DiagramView): boolean {
    const { x, y, width, height } = this.box;
    return (
      x * view.k + view.x >= 0 &&
      y * view.k + view.y >= 0 &&
      (x + width) * view.k + view.x <= this.width &&
      (y + height) * view.k + view.y <= this.height
    );
  }

  // ── the worker ─────────────────────────────────────────────────────────────

  private send(request: DiagramRequest): void {
    this.worker.postMessage(request);
  }

  private ask(request: (id: number) => DiagramRequest): Promise<DiagramReply> {
    const id = ++this.asks;
    return new Promise((resolve) => {
      this.answers.set(id, resolve);
      this.send(request(id));
    });
  }

  private answer(reply: DiagramReply): void {
    const done = this.answers.get(reply.id);
    this.answers.delete(reply.id);
    if (this.over) reply.image?.close();
    else done?.(reply);
  }

  private async paint(piece: DiagramPiece): Promise<ImageBitmap | undefined> {
    return (await this.ask((id) => ({ type: "piece", id, ...piece }))).image;
  }

  // What is drawn is no longer right. The worker hears of it once, however much changes together.
  private changed(): void {
    if (this.version++ !== this.told) return;
    queueMicrotask(() => {
      if (!this.over) this.tell();
    });
  }

  private tell(): void {
    const { model, xs, ys, emphasis, colors, held, version, box } = this;
    this.told = version;
    if (this.sent !== model) this.send({ type: "model", model });
    this.sent = model;
    this.send({ type: "scene", xs, ys, emphasis, colors, held });
    // Another diagram is not flown to: what is on screen is painted first, then all of it.
    if (this.waiting && this.flight) {
      this.current = this.flight.to;
      this.flight = null;
    }
    if (model.cards.length === 0) {
      this.waiting = false;
      this.hooks.ready();
    } else {
      void this.sharpen();
      void this.shrink(version, box);
    }
    this.stir();
  }

  private async shrink(version: number, box: DiagramBox): Promise<void> {
    const scale = Math.min(1, FULL / Math.max(box.width, box.height));
    const x = box.x - 20 / scale;
    const y = box.y - 20 / scale;
    const image = await this.paint({
      x,
      y,
      scale,
      width: Math.ceil(box.width * scale) + 40,
      height: Math.ceil(box.height * scale) + 40,
      detail: scale,
    });
    if (!image) return;
    if (version !== this.version) return image.close();
    this.whole?.image.close();
    this.whole = { image, scale, x, y };
    this.next();
  }

  // Exactly what is on screen, for as long as it stays so.
  private async sharpen(): Promise<void> {
    const { current: view, version, ratio } = this;
    const { width, height } = this.canvas;
    if (this.width === 0 || this.model.cards.length === 0 || this.flight) return;
    const asked = [version, view.x, view.y, view.k, width, height].join();
    if (asked === this.stillAsked) return;
    this.stillAsked = asked;
    const scale = view.k * ratio;
    const image = await this.paint({
      x: -view.x / view.k,
      y: -view.y / view.k,
      scale,
      width,
      height,
      detail: DiagramTiles.detailOf(scale),
    });
    // One painted before another diagram was given shows the one that is gone.
    if (image && this.waiting && version !== this.version) return image.close();
    if (image) {
      this.still?.image.close();
      this.still = { image, view, version };
    } else if (this.stillAsked === asked) this.stillAsked = "";
    if (this.waiting) {
      this.waiting = false;
      this.hooks.ready();
    }
    this.next();
  }

  // ── frames ─────────────────────────────────────────────────────────────────

  // Something moved: draw, and once it has been still for a moment have it painted sharp.
  private stir(): void {
    clearTimeout(this.resting);
    this.resting = setTimeout(() => void this.sharpen(), REST);
    this.next();
  }

  private next(): void {
    if (this.frame !== 0 || this.over) return;
    this.frame = requestAnimationFrame((now) => {
      this.frame = 0;
      this.step(now);
    });
  }

  private step(now: number): void {
    if (this.flight) this.fly(this.flight, now);
    if (this.width === 0 || this.height === 0) return;
    this.draw();
    const { model, xs, ys, box, current, width, height, ratio, colors } = this;
    this.map.toggleAttribute("data-whole", this.showsAll(current));
    this.minimap.draw(model, xs, ys, box, current, { width, height, ratio }, colors);
  }

  private fly(flight: NonNullable<DiagramBoard["flight"]>, now: number): void {
    const { from, to, start } = flight;
    const passed = clamp((now - start) / FLIGHT, 0, 1);
    const eased = 1 - (1 - passed) ** 3;
    // Zoom goes by ratio, and the point that stays put between the two views stays put on the way.
    const k = from.k * (to.k / from.k) ** eased;
    const share = Math.abs(to.k - from.k) < 1e-6 ? eased : (k - from.k) / (to.k - from.k);
    this.current = {
      k,
      x: from.x + (to.x - from.x) * share,
      y: from.y + (to.y - from.y) * share,
    };
    if (passed >= 1) {
      this.current = to;
      this.flight = null;
    }
    this.stir();
  }

  private draw(): void {
    if (this.waiting) return;
    const { context, ratio, still, colors, version, current: view } = this;
    const { width, height } = this.canvas;
    const frame: DiagramFrame = { view, ratio, width, height, box: this.box, version };
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.globalAlpha = 1;
    const settled =
      still !== null &&
      still.view.x === view.x &&
      still.view.y === view.y &&
      still.view.k === view.k &&
      still.image.width === width &&
      still.image.height === height;
    if (settled) {
      // One from before a change does until the new one is there.
      context.drawImage(still.image, 0, 0);
      if (still.version === version) this.tiles.prepare(frame);
      if (this.landing && still.version >= this.landing.version) this.landing = null;
    } else {
      context.fillStyle = colors.page;
      context.fillRect(0, 0, width, height);
      const current = this.tiles.draw(context, frame, this.whole);
      if (this.landing && current) this.landing = null;
    }
    const lifted = this.landing?.card ?? this.held;
    if (lifted >= 0) this.light({ card: lifted, row: -1 }, true);
    else if (this.pointed) this.light(this.pointed, false);
  }

  // What is pointed at or dragged, with its lines, over the rest: the tiles stay as they are.
  private light(spot: DiagramSpot, lifted: boolean): void {
    const { context, colors, xs, ys, model, ratio, current: view } = this;
    const card = model.cards[spot.card];
    if (!card) return;
    const scale = view.k * ratio;
    context.setTransform(scale, 0, 0, scale, view.x * ratio, view.y * ratio);
    const mine = (at: number, row: number) =>
      at === spot.card && (spot.row < 0 || row === spot.row);
    const touches = (tie: DiagramTie) =>
      (mine(tie.from, tie.fromRow) || mine(tie.to, tie.toRow)) &&
      (tie.from !== tie.to || spot.row >= 0);
    const lit = model.ties.filter(touches);
    const curves = lit.map((tie) => DiagramPath.curve(tie, xs, ys));
    context.strokeStyle = context.fillStyle = colors.primary;
    context.lineWidth = Math.max(1.8, 1.4 / view.k);
    context.beginPath();
    for (const curve of curves) DiagramPath.line(context, curve);
    context.stroke();
    if (scale >= DiagramPainter.ARROWS) {
      context.beginPath();
      for (const curve of curves) DiagramPath.head(context, curve, 9);
      context.fill();
    }

    const rows = new Set<string>();
    const cards = new Set<number>();
    for (const tie of lit) {
      for (const [at, row] of [
        [tie.from, tie.fromRow],
        [tie.to, tie.toRow],
      ] as const) {
        if (at !== spot.card) cards.add(at);
        if (row >= 0) rows.add(`${at}/${row}`);
      }
    }
    if (spot.row >= 0) rows.add(`${spot.card}/${spot.row}`);
    context.fillStyle = colors.soft;
    for (const key of rows) {
      const [at = 0, row = 0] = key.split("/").map(Number);
      const top = (ys[at] ?? 0) + Diagram.HEAD + row * Diagram.ROW;
      context.fillRect((xs[at] ?? 0) + 1, top + 1, Diagram.WIDTH - 2, Diagram.ROW - 1);
    }
    context.lineWidth = Math.max(1.25, 1 / view.k);
    context.beginPath();
    for (const at of cards) this.outline(at);
    context.stroke();

    if (lifted && this.heldImage)
      context.drawImage(
        this.heldImage,
        xs[spot.card] ?? 0,
        ys[spot.card] ?? 0,
        Diagram.WIDTH,
        card.height,
      );
    context.lineWidth = Math.max(2, 1.75 / view.k);
    context.beginPath();
    this.outline(spot.card);
    context.stroke();
    if (!lifted) this.name(spot);
  }

  private outline(card: number): void {
    const height = this.model.cards[card]?.height ?? 0;
    const [x, y] = this.cornerOf(card);
    this.context.roundRect(x, y, Diagram.WIDTH, height, this.colors.radius);
  }

  // The full name over what is pointed at, when it is too small or too long to be read in it.
  private name(spot: DiagramSpot): void {
    const { context, colors, ratio, current: view } = this;
    const card = this.model.cards[spot.card];
    const row = card?.rows[spot.row];
    if (!card) return;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.font = `500 13px ${colors.sans}`;
    const small = view.k < NAMED;
    const long = row !== undefined && context.measureText(row.lead + row.label).width > 150;
    const text = row ? row.id : `${card.path}${card.title}`;
    if (!small && !long) return;
    const width = Math.min(context.measureText(text).width + 20, this.width - 16);
    const top = (this.ys[spot.card] ?? 0) + (row ? Diagram.HEAD + spot.row * Diagram.ROW : 0);
    const bottom = top + (row ? Diagram.ROW : card.height);
    const middle = ((this.xs[spot.card] ?? 0) + Diagram.WIDTH / 2) * view.k + view.x;
    const left = clamp(middle - width / 2, 8, Math.max(8, this.width - width - 8));
    const above = top * view.k + view.y - 34;
    const y = above > 6 ? above : bottom * view.k + view.y + 8;
    context.beginPath();
    context.roundRect(left, y, width, 28, Math.min(6, colors.radius));
    context.fillStyle = colors.surface;
    context.fill();
    context.lineWidth = 1;
    context.strokeStyle = colors.border;
    context.stroke();
    context.fillStyle = colors.fg;
    context.textAlign = "left";
    context.textBaseline = "middle";
    context.fillText(text, left + 10, y + 14.5, width - 20);
  }

  private resize(): void {
    const { canvas } = this;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const ratio = Math.min(3, window.devicePixelRatio || 1);
    if (width === 0 || height === 0) return;
    if (width === this.width && height === this.height && ratio === this.ratio) return;
    const first = this.width === 0;
    const all =
      !first &&
      this.model.cards.length > 0 &&
      (this.fitted || this.showsAll(this.flight?.to ?? this.current));
    // What was in the middle stays there, and what was all in view stays all in view.
    if (!first)
      this.current = {
        k: this.current.k,
        x: this.current.x + (width - this.width) / 2,
        y: this.current.y + (height - this.height) / 2,
      };
    this.width = width;
    this.height = height;
    this.ratio = ratio;
    if (all && (this.fitted || !this.showsAll(this.current))) this.fit(true);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    // Setting its size emptied the canvas.
    this.context.fillStyle = this.colors.page;
    this.context.fillRect(0, 0, canvas.width, canvas.height);
    this.draw();
    this.stir();
    if (this.waiting) void this.sharpen();
  }

  private recolor(): void {
    const colors = DiagramPalette.read(this.canvas);
    if (JSON.stringify(colors) === JSON.stringify(this.colors)) return;
    this.colors = colors;
    this.minimap.forget();
    this.changed();
  }
}
