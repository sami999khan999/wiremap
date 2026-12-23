import { DiagramPainter, type DiagramPiece } from "./diagram-painter.js";

export interface DiagramView {
  readonly x: number;
  readonly y: number;
  readonly k: number;
}

export interface DiagramBox {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface DiagramPicture {
  readonly image: ImageBitmap;
  readonly scale: number;
  readonly x: number;
  readonly y: number;
}

// What a frame is drawn from. `ratio` is device pixels to one of the page's.
export interface DiagramFrame {
  readonly view: DiagramView;
  readonly ratio: number;
  readonly width: number;
  readonly height: number;
  readonly box: DiagramBox;
  readonly version: number;
}

interface Tile {
  readonly image: ImageBitmap;
  readonly version: number;
}

interface Slot {
  readonly column: number;
  readonly row: number;
  readonly key: string;
  readonly tile: Tile | undefined;
}

interface Sheet {
  // How large one tile is on the canvas at this frame's zoom.
  readonly size: number;
  readonly slots: readonly Slot[];
}

const TILE = 512;
// Tiles kept, a megabyte each, and asked for at once: few, so what is asked is in view now.
const KEPT = 110;
const ASKED = 3;
const FADE = 200;

// The diagram cut into square tiles the worker paints, as a street map is. A tile stays on
// screen until the one replacing it is there, so a change or a zoom never shows a gap.
export class DiagramTiles {
  private readonly tiles = new Map<string, Tile>();
  private readonly asked = new Set<string>();
  // The zoom whose tiles are shown, and the one they fade in over.
  private shown: number | null = null;
  private fading: { readonly from: number; readonly start: number } | null = null;
  // Tiles older than this show another diagram.
  private since = 0;

  public constructor(
    private readonly ask: (piece: DiagramPiece) => Promise<ImageBitmap | undefined>,
    private readonly arrived: () => void,
  ) {}

  // Zooms a factor of the square root of two apart: never enlarged, never much too big.
  public static detailOf(scale: number): number {
    return DiagramTiles.scaleOf(DiagramTiles.levelOf(scale));
  }

  public clear(since: number): void {
    for (const tile of this.tiles.values()) tile.image.close();
    this.tiles.clear();
    this.since = since;
    this.shown = null;
    this.fading = null;
  }

  // Asks for this frame's tiles while a sharp picture stands in, so they are there when it moves.
  public prepare(frame: DiagramFrame): void {
    const level = DiagramTiles.levelOf(frame.view.k * frame.ratio);
    const sheet = this.sheet(level, frame);
    this.want(sheet, level, frame);
    if (sheet.slots.some((slot) => !slot.tile)) return;
    this.shown = level;
    this.fading = null;
  }

  // Puts the tiles in place and says whether all of them are there and current.
  public draw(
    context: CanvasRenderingContext2D,
    frame: DiagramFrame,
    whole: DiagramPicture | null,
  ): boolean {
    const level = DiagramTiles.levelOf(frame.view.k * frame.ratio);
    const now = this.sheet(level, frame);
    const complete = now.slots.every((slot) => slot.tile);
    if (complete && this.shown !== level) this.turn(level);
    const passed = this.fading ? (performance.now() - this.fading.start) / FADE : 1;
    if (passed >= 1) this.fading = null;

    const base = this.fading?.from ?? this.shown;
    const under = base === null || base === level ? now : this.sheet(base, frame);
    if (under.slots.some((slot) => !slot.tile)) {
      if (whole) this.backdrop(context, frame, whole);
      if (level !== base) this.put(context, now, frame);
    }
    this.put(context, under, frame);
    if (base !== null && Math.abs(base - level) > 4) {
      // Far from the zoom they are for they are a blur: the right ones show as they come.
      this.put(context, now, frame);
    } else if (this.fading && this.shown !== null) {
      context.globalAlpha = Math.max(0, passed);
      this.put(context, this.shown === level ? now : this.sheet(this.shown, frame), frame);
      context.globalAlpha = 1;
      this.arrived();
    }
    this.want(now, level, frame);
    return complete && now.slots.every((slot) => slot.tile?.version === frame.version);
  }

  private static scaleOf(level: number): number {
    return 2 ** (level / 2);
  }

  private static levelOf(scale: number): number {
    return Math.ceil(Math.log2(scale) * 2 - 0.01);
  }

  private turn(level: number): void {
    const from = this.shown;
    const alike =
      from === null ||
      DiagramPainter.looksAlike(DiagramTiles.scaleOf(from), DiagramTiles.scaleOf(level));
    this.fading = alike ? null : { from, start: performance.now() };
    this.shown = level;
  }

  private sheet(level: number, frame: DiagramFrame): Sheet {
    const { view, ratio, width, height, box } = frame;
    const scale = DiagramTiles.scaleOf(level);
    const span = TILE / scale;
    const size = span * view.k * ratio;
    const left = view.x * ratio;
    const top = view.y * ratio;
    const pad = 260;
    const slots: Slot[] = [];
    for (let row = Math.floor(-top / size); row * size + top < height; row += 1) {
      for (let column = Math.floor(-left / size); column * size + left < width; column += 1) {
        // Out there is nothing to paint but the dots, and from afar not even those.
        const empty =
          (column + 1) * span < box.x - pad ||
          column * span > box.x + box.width + pad ||
          (row + 1) * span < box.y - pad ||
          row * span > box.y + box.height + pad;
        if (scale <= DiagramPainter.DOTS && empty) continue;
        const key = `${level}/${column}/${row}`;
        slots.push({ column, row, key, tile: this.tiles.get(key) });
      }
    }
    return { size, slots };
  }

  private backdrop(
    context: CanvasRenderingContext2D,
    frame: DiagramFrame,
    whole: DiagramPicture,
  ): void {
    // Only the part in view: all of it at this size can be many screens wide.
    const zoom = (frame.view.k * frame.ratio) / whole.scale;
    const x = (whole.x * frame.view.k + frame.view.x) * frame.ratio;
    const y = (whole.y * frame.view.k + frame.view.y) * frame.ratio;
    const left = Math.max(0, Math.floor(-x / zoom));
    const top = Math.max(0, Math.floor(-y / zoom));
    const width = Math.min(whole.image.width, Math.ceil((frame.width - x) / zoom)) - left;
    const height = Math.min(whole.image.height, Math.ceil((frame.height - y) / zoom)) - top;
    if (width <= 0 || height <= 0) return;
    context.drawImage(
      whole.image,
      left,
      top,
      width,
      height,
      x + left * zoom,
      y + top * zoom,
      width * zoom,
      height * zoom,
    );
  }

  private put(context: CanvasRenderingContext2D, sheet: Sheet, frame: DiagramFrame): void {
    const left = frame.view.x * frame.ratio;
    const top = frame.view.y * frame.ratio;
    for (const { column, row, key, tile } of sheet.slots) {
      if (!tile) continue;
      // The newest used are last, so the oldest go first.
      this.tiles.delete(key);
      this.tiles.set(key, tile);
      // Edges on whole pixels, or a seam shows between two.
      const x = Math.round(column * sheet.size + left);
      const y = Math.round(row * sheet.size + top);
      const width = Math.round((column + 1) * sheet.size + left) - x;
      const height = Math.round((row + 1) * sheet.size + top) - y;
      context.drawImage(tile.image, x, y, width, height);
    }
  }

  private want(sheet: Sheet, level: number, frame: DiagramFrame): void {
    const middleX = (frame.width / 2 - frame.view.x * frame.ratio) / sheet.size - 0.5;
    const middleY = (frame.height / 2 - frame.view.y * frame.ratio) / sheet.size - 0.5;
    const off = (slot: Slot) => Math.hypot(slot.column - middleX, slot.row - middleY);
    const wanted = sheet.slots
      .filter((slot) => slot.tile?.version !== frame.version && !this.asked.has(slot.key))
      .sort((a, b) => off(a) - off(b))
      .slice(0, Math.max(0, ASKED - this.asked.size));
    for (const slot of wanted) void this.fetch(slot, level, frame.version);
  }

  private async fetch(slot: Slot, level: number, version: number): Promise<void> {
    const scale = DiagramTiles.scaleOf(level);
    this.asked.add(slot.key);
    const image = await this.ask({
      x: (slot.column * TILE) / scale,
      y: (slot.row * TILE) / scale,
      scale,
      width: TILE,
      height: TILE,
      detail: scale,
    });
    this.asked.delete(slot.key);
    if (image && version < this.since) image.close();
    else if (image) {
      this.tiles.get(slot.key)?.image.close();
      this.tiles.delete(slot.key);
      this.tiles.set(slot.key, { image, version });
      for (const [key, tile] of this.tiles) {
        if (this.tiles.size <= KEPT) break;
        tile.image.close();
        this.tiles.delete(key);
      }
    }
    this.arrived();
  }
}
