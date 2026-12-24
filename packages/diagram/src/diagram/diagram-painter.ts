import { DiagramEmphasis } from "./diagram-emphasis.js";
import {
  Diagram,
  type DiagramCard,
  type DiagramLine,
  type DiagramMark,
  type DiagramModel,
  type DiagramRow,
  type DiagramTie,
  type DiagramTone,
} from "./diagram-model.js";
import { type DiagramContext, type DiagramCurve, DiagramPath } from "./diagram-path.js";

// Every colour resolved from the twelve by the page, because a worker has no stylesheet.
export interface DiagramColors {
  readonly page: string;
  readonly surface: string;
  readonly muted: string;
  readonly border: string;
  readonly fg: string;
  readonly fgMuted: string;
  readonly primary: string;
  readonly warning: string;
  // An outline that is linked to what is picked, a tint behind a row, a chip, a caution chip.
  readonly linked: string;
  readonly soft: string;
  readonly chip: string;
  readonly caution: string;
  readonly tones: Readonly<Record<DiagramTone, string>>;
  readonly sans: string;
  readonly mono: string;
  // How round a card is, from the theme. Smaller parts are never rounder than their card.
  readonly radius: number;
}

export interface DiagramScene {
  readonly model: DiagramModel;
  readonly xs: Float64Array;
  readonly ys: Float64Array;
  readonly emphasis: DiagramEmphasis;
  readonly colors: DiagramColors;
  // The card being dragged, which the page draws itself; -1 for none.
  readonly held: number;
}

export interface DiagramPiece {
  readonly x: number;
  readonly y: number;
  readonly scale: number;
  readonly width: number;
  readonly height: number;
  // The zoom that says how much of a card is drawn, when it is not `scale`: a picture between
  // two zooms shows what the tiles around it show.
  readonly detail: number;
}

interface Bundle {
  readonly line: DiagramLine;
  readonly dashed: boolean;
  readonly weight: number;
  readonly ties: { readonly tie: DiagramTie; readonly index: number }[];
}

// Between these two zooms small text gives way, step by step, to bars where it stood.
const TEXT = 0.76;
const BARS = 0.6;
// From here down a card's name grows, so it can still be read when nothing else can.
const NAMES = 0.86;
// Under this nothing is written at all, and every card is drawn in a few strokes.
const BLOCK = 0.1;
const GRID = 24;
const EDGE = 16;
const FADED = 0.32;
const CHEVRON_RIGHT = "m9 6 6 6-6 6";
const CHEVRON_DOWN = "m6 9 6 6 6-6";
const COMMENT = "M4 5h16v11H9l-5 4Z";
const PIN = "M12 17v5M9 3h6l-1 6 3 3v2H7v-2l3-3Z";

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
// How far from `a` to `b` a zoom is, 0 to 1, by ratio, as zooming goes.
const along = (value: number, a: number, b: number) =>
  clamp(Math.log(value / a) / Math.log(b / a), 0, 1);

// Draws any part of the diagram at any size. One lives in the worker and keeps what it
// measured, because measuring text is the slow part.
export class DiagramPainter {
  // From here up the page has its dots, and from here up a line has an arrow.
  public static readonly DOTS = 0.5;
  public static readonly ARROWS = 0.3;

  private readonly widths = new Map<string, number>();
  private readonly paths = new Map<string, Path2D>();
  private bundles: { readonly ties: readonly DiagramTie[]; readonly list: Bundle[] } | null = null;

  // Below this zoom, and above 1, a card is drawn alike at every zoom.
  public static looksAlike(a: number, b: number): boolean {
    const look = (scale: number) => (scale < BLOCK ? 0 : scale > 1 ? 1 : scale);
    return look(a) === look(b);
  }

  public forget(): void {
    this.widths.clear();
    this.bundles = null;
  }

  public paint(context: DiagramContext, scene: DiagramScene, piece: DiagramPiece): void {
    const { model, xs, ys, colors, held } = scene;
    const { x, y, scale, width, height, detail } = piece;
    const right = x + width / scale;
    const bottom = y + height / scale;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.globalAlpha = 1;
    context.fillStyle = colors.page;
    context.fillRect(0, 0, width, height);
    context.setTransform(scale, 0, 0, scale, -x * scale, -y * scale);
    if (detail > DiagramPainter.DOTS) this.dots(context, colors, piece, right, bottom);
    this.lines(context, scene, piece, right, bottom);

    const seen: number[] = [];
    model.cards.forEach((card, index) => {
      const left = xs[index] ?? 0;
      const top = ys[index] ?? 0;
      if (index === held || left > right || top > bottom) return;
      if (left + Diagram.WIDTH >= x && top + card.height >= y) seen.push(index);
    });
    for (const index of seen) {
      const card = model.cards[index];
      if (!card) continue;
      context.translate(xs[index] ?? 0, ys[index] ?? 0);
      this.card(context, scene, card, index, scale, detail);
      context.translate(-(xs[index] ?? 0), -(ys[index] ?? 0));
    }
    context.globalAlpha = 1;
  }

  private dots(
    context: DiagramContext,
    colors: DiagramColors,
    piece: DiagramPiece,
    right: number,
    bottom: number,
  ): void {
    const size = 1.5 / piece.scale;
    context.fillStyle = colors.border;
    context.globalAlpha = along(piece.detail, 0.4, 1);
    context.beginPath();
    for (let x = Math.floor(piece.x / GRID) * GRID; x < right; x += GRID)
      for (let y = Math.floor(piece.y / GRID) * GRID; y < bottom; y += GRID)
        context.rect(x, y, size, size);
    context.fill();
    context.globalAlpha = 1;
  }

  // Lines go under the cards: the ones that step back, the plain ones, then the lit ones.
  private lines(
    context: DiagramContext,
    scene: DiagramScene,
    piece: DiagramPiece,
    right: number,
    bottom: number,
  ): void {
    const { model, xs, ys, colors, emphasis, held } = scene;
    const thin = Math.max(1, 1 / piece.scale);
    // Hundreds of lines seen from afar would be a grey field with the cards lost in it.
    const crowd = 1 - along(piece.detail, 0.8, 0.1) * (1 - clamp(140 / model.ties.length, 0.3, 1));
    const strokes: Readonly<Record<DiagramLine, readonly [color: string, alpha: number]>> = {
      plain: [colors.fgMuted, 0.42],
      warning: [colors.warning, 0.85],
      accent: [colors.primary, 0.7],
    };
    for (const state of [DiagramEmphasis.FADED, DiagramEmphasis.NORMAL, DiagramEmphasis.LINKED]) {
      const lit = state === DiagramEmphasis.LINKED;
      for (const bundle of this.bundled(model.ties)) {
        const curves: DiagramCurve[] = [];
        for (const { tie, index } of bundle.ties) {
          if (emphasis.ties[index] !== state || tie.from === held || tie.to === held) continue;
          if (tie.from === tie.to && !lit) continue;
          const curve = DiagramPath.curve(tie, xs, ys);
          if (!DiagramPath.outside(curve, piece.x, piece.y, right, bottom)) curves.push(curve);
        }
        if (curves.length === 0) continue;
        const [color, alpha] = strokes[bundle.line];
        context.strokeStyle = context.fillStyle = lit ? colors.primary : color;
        context.globalAlpha = lit
          ? 1
          : (state === DiagramEmphasis.FADED ? 0.14 : 1) * alpha * crowd;
        context.lineWidth = thin * (lit ? Math.max(1.8, bundle.weight) : bundle.weight);
        if (bundle.dashed) context.setLineDash([5 * thin, 4 * thin]);
        context.beginPath();
        for (const curve of curves) DiagramPath.line(context, curve);
        context.stroke();
        context.setLineDash([]);
        if (piece.detail < DiagramPainter.ARROWS) continue;
        context.beginPath();
        for (const curve of curves) DiagramPath.head(context, curve, lit ? 9 : 7 + bundle.weight);
        context.fill();
      }
    }
    context.globalAlpha = 1;
  }

  // Ties that are drawn with the same pen, so each kind is one path and not one per line.
  private bundled(ties: readonly DiagramTie[]): readonly Bundle[] {
    if (this.bundles?.ties === ties) return this.bundles.list;
    const byPen = new Map<string, Bundle>();
    ties.forEach((tie, index) => {
      const weight = tie.count > 20 ? 1.9 : tie.count > 5 ? 1.4 : 1;
      const pen = `${tie.line}${tie.dashed}${weight}`;
      const bundle = byPen.get(pen) ?? { line: tie.line, dashed: tie.dashed, weight, ties: [] };
      bundle.ties.push({ tie, index });
      byPen.set(pen, bundle);
    });
    this.bundles = { ties, list: [...byPen.values()] };
    return this.bundles.list;
  }

  private card(
    context: DiagramContext,
    scene: DiagramScene,
    card: DiagramCard,
    index: number,
    scale: number,
    detail: number,
  ): void {
    const { colors, emphasis } = scene;
    const state = emphasis.cards[index] ?? DiagramEmphasis.NORMAL;
    const strength = state === DiagramEmphasis.FADED ? FADED : 1;
    const words = 1 - along(detail, TEXT, BARS);
    const box = (inset: number, radius: number) => {
      context.beginPath();
      context.roundRect(
        inset,
        inset,
        Diagram.WIDTH - inset * 2,
        card.height - inset * 2,
        Math.max(0, radius),
      );
    };

    // On the page's colour first: a card that steps back still hides the lines under it.
    box(0, colors.radius);
    context.globalAlpha = 1;
    context.fillStyle = colors.page;
    context.fill();
    context.globalAlpha = strength;
    if (detail > DiagramPainter.ARROWS && strength === 1) {
      context.fillStyle = colors.border;
      context.globalAlpha = 0.55;
      context.beginPath();
      context.roundRect(0.5, 1.5, Diagram.WIDTH - 1, card.height, colors.radius);
      context.fill();
      context.globalAlpha = 1;
      box(0, colors.radius);
    }
    context.fillStyle = colors.surface;
    context.fill();
    if (card.rows.length > 0) {
      context.fillStyle = colors.muted;
      context.beginPath();
      context.roundRect(0, 0, Diagram.WIDTH, Diagram.HEAD, [colors.radius, colors.radius, 0, 0]);
      context.globalAlpha = strength * 0.55;
      context.fill();
      context.globalAlpha = strength;
    }

    this.title(context, card, colors, detail, words, strength);
    if (words > 0) this.facts(context, card, colors, strength * words);
    this.rows(context, scene, card, index, scale, detail, words, strength);

    // Never thinner than a pixel, or cards above one another run together.
    context.globalAlpha = strength;
    const picked = state === DiagramEmphasis.PICKED;
    context.lineWidth = Math.max(picked ? 2 : 1, (picked ? 2 : 1) / scale);
    context.strokeStyle = picked
      ? colors.primary
      : state === DiagramEmphasis.LINKED
        ? colors.linked
        : colors.border;
    box(0.5, colors.radius - 0.5);
    if (card.rows.length > 0) {
      context.moveTo(0, Diagram.HEAD);
      context.lineTo(Diagram.WIDTH, Diagram.HEAD);
    }
    context.stroke();
    if (picked) {
      context.lineWidth = Math.max(4, 4 / scale);
      context.globalAlpha = 0.22;
      box(-context.lineWidth / 2 - 0.5, colors.radius + context.lineWidth / 2);
      context.stroke();
    }
    context.globalAlpha = 1;
  }

  // The name grows as the card shrinks, so the map can be read from further away.
  private title(
    context: DiagramContext,
    card: DiagramCard,
    colors: DiagramColors,
    detail: number,
    words: number,
    strength: number,
  ): void {
    const resting = card.path === "" ? 28 : 22;
    const y = resting + (Diagram.HEAD / 2 - resting) * (1 - words);
    const taken =
      words > 0 ? 24 + (card.mark ? this.chipWidth(context, card.mark, colors) + 6 : 0) : 0;
    const room = Diagram.WIDTH - EDGE * 2 - taken * words;
    if (detail < BLOCK) {
      // Too small to read: a bar as long as the name is.
      context.fillStyle = colors.fg;
      context.globalAlpha = strength * 0.5;
      context.fillRect(EDGE, y - 12, Math.min(room, card.title.length * 17), 24);
      context.globalAlpha = strength;
      return;
    }
    context.textAlign = "left";
    context.textBaseline = "middle";
    context.font = `600 14px ${colors.sans}`;
    const natural = this.measure(context, card.title);
    const wanted = 14 * (NAMES / detail);
    const size = Math.round(clamp(Math.min(wanted, (14 * room) / natural), 14, 44));
    context.font = `600 ${size}px ${colors.sans}`;
    this.write(context, card.title, EDGE, y + 1, room, colors.fg);
  }

  private facts(
    context: DiagramContext,
    card: DiagramCard,
    colors: DiagramColors,
    alpha: number,
  ): void {
    const inner = Diagram.WIDTH - EDGE * 2;
    context.globalAlpha = alpha;
    const chevron = card.open ? CHEVRON_DOWN : CHEVRON_RIGHT;
    this.icon(context, chevron, Diagram.WIDTH - EDGE - 13, 13, 18, colors.fgMuted);
    if (card.mark) this.chip(context, card.mark, Diagram.WIDTH - EDGE - 20, 22, colors);
    if (card.path !== "") {
      context.font = `400 12px ${colors.mono}`;
      this.write(context, card.path, EDGE, 41, inner, colors.fgMuted);
    }
    const y = card.path === "" ? 51 : 60;
    let end = Diagram.WIDTH - EDGE;
    context.font = `400 12px ${colors.sans}`;
    if (card.badge) {
      const wide = this.measure(context, card.badge);
      end -= wide;
      context.fillStyle = colors.fgMuted;
      context.fillText(card.badge, end, y);
    }
    if (card.tone) {
      end -= 14;
      this.square(context, end, y, colors.tones[card.tone], colors.radius);
    }
    this.write(context, card.facts, EDGE, y, end - EDGE - 10, colors.fgMuted);
  }

  private rows(
    context: DiagramContext,
    scene: DiagramScene,
    card: DiagramCard,
    index: number,
    scale: number,
    detail: number,
    words: number,
    strength: number,
  ): void {
    if (card.rows.length === 0) return;
    const { colors, emphasis } = scene;
    const states = emphasis.rows[index];
    // Fewer bars when they would run into each other.
    const each = Math.max(1, Math.ceil(2.6 / (Diagram.ROW * scale)));
    const bar = Math.max(7, 1 / scale);
    for (let at = 0; at < card.rows.length; at += words > 0 ? 1 : each) {
      const row = card.rows[at] as DiagramRow;
      const y = Diagram.HEAD + at * Diagram.ROW + Diagram.ROW / 2;
      const state = states?.[at] ?? DiagramEmphasis.NORMAL;
      const alpha = strength < 1 ? strength : state === DiagramEmphasis.FADED ? 0.38 : 1;
      if (state >= DiagramEmphasis.LINKED) {
        context.globalAlpha = state === DiagramEmphasis.PICKED ? 1 : 0.55;
        context.fillStyle = colors.soft;
        context.fillRect(1, y - Diagram.ROW / 2 + 1, Diagram.WIDTH - 2, Diagram.ROW - 1);
        if (state === DiagramEmphasis.PICKED) {
          context.fillStyle = colors.primary;
          context.fillRect(1, y - Diagram.ROW / 2 + 1, 3, Diagram.ROW - 1);
        }
      }
      if (words < 1) {
        // Bars where the text stood: together the two are as strong as the text was.
        context.globalAlpha = alpha * (1 - words) * 0.4;
        context.fillStyle = colors.fg;
        const long = clamp((row.lead.length + row.label.length) * 6.4, 24, Diagram.WIDTH - 90);
        context.fillRect(EDGE + 18, y - bar / 2, long, bar);
      }
      context.globalAlpha = alpha * (detail < BLOCK ? 0.7 : 1);
      this.square(context, EDGE, y, colors.tones[row.tone], colors.radius);
      if (words > 0) this.row(context, row, y, state, colors, alpha * words);
    }
    context.globalAlpha = strength;
  }

  private row(
    context: DiagramContext,
    row: DiagramRow,
    y: number,
    state: number,
    colors: DiagramColors,
    alpha: number,
  ): void {
    context.globalAlpha = alpha;
    let end = Diagram.WIDTH - EDGE;
    context.font = `400 12px ${colors.sans}`;
    end -= this.measure(context, row.note);
    context.fillStyle = colors.fgMuted;
    context.fillText(row.note, end, y + 0.5);
    if (row.badge) {
      const wide = this.measure(context, row.badge) + 10;
      end -= wide + 6;
      this.tag(context, end, y, wide, colors.caution, colors.radius);
      context.fillStyle = colors.fg;
      context.fillText(row.badge, end + 5, y + 0.5);
    }
    if (row.mark) end -= this.chip(context, row.mark, end - 6, y, colors) + 6;
    context.font = `${state === DiagramEmphasis.PICKED ? 600 : 500} 13px ${colors.sans}`;
    const start = EDGE + 18;
    const room = end - start - 10;
    const name = this.measure(context, row.label);
    const lead = this.leadIn(context, row.lead, room - name);
    if (lead !== "") {
      context.fillStyle = colors.fgMuted;
      context.fillText(lead, start, y + 0.5);
    }
    const offset = lead === "" ? 0 : this.measure(context, lead);
    this.write(context, row.label, start + offset, y + 0.5, room - offset, colors.fg);
  }

  // As much of the folder as there is room for, from its end: the nearest folder says most.
  private leadIn(context: DiagramContext, lead: string, room: number): string {
    let rest = lead;
    while (rest !== "" && this.measure(context, rest) > room)
      rest = rest.slice(rest.indexOf("/") + 1);
    return rest;
  }

  private square(
    context: DiagramContext,
    x: number,
    y: number,
    color: string,
    radius: number,
  ): void {
    context.fillStyle = color;
    context.beginPath();
    context.roundRect(x, y - 4.5, 9, 9, Math.min(2, radius));
    context.fill();
  }

  private tag(
    context: DiagramContext,
    x: number,
    y: number,
    wide: number,
    color: string,
    radius: number,
  ): void {
    context.fillStyle = color;
    context.beginPath();
    context.roundRect(x, y - 9, wide, 18, Math.min(4, radius));
    context.fill();
  }

  private chipWidth(context: DiagramContext, mark: DiagramMark, colors: DiagramColors): number {
    context.font = `500 12px ${colors.sans}`;
    return mark.count > 0 ? 25 + this.measure(context, String(mark.count)) : 20;
  }

  // Open comments, and a pin when one of them is a note. Its right edge is at `right`.
  private chip(
    context: DiagramContext,
    mark: DiagramMark,
    right: number,
    y: number,
    colors: DiagramColors,
  ): number {
    const wide = this.chipWidth(context, mark, colors);
    const left = right - wide;
    this.tag(context, left, y, wide, colors.chip, colors.radius);
    this.icon(context, mark.pinned ? PIN : COMMENT, left + 4, y - 6, 12, colors.fg);
    if (mark.count > 0) {
      context.fillStyle = colors.fg;
      context.fillText(String(mark.count), left + 20, y + 0.5);
    }
    return wide;
  }

  private icon(
    context: DiagramContext,
    shape: string,
    x: number,
    y: number,
    size: number,
    color: string,
  ): void {
    const path = this.paths.get(shape) ?? new Path2D(shape);
    this.paths.set(shape, path);
    context.save();
    context.translate(x, y);
    context.scale(size / 24, size / 24);
    context.lineWidth = 2;
    context.lineCap = context.lineJoin = "round";
    context.strokeStyle = color;
    context.stroke(path);
    context.restore();
  }

  // Text that does not fit fades out where the room ends, instead of being cut with dots.
  private write(
    context: DiagramContext,
    text: string,
    x: number,
    y: number,
    room: number,
    color: string,
  ): void {
    if (room <= 0) return;
    if (this.measure(context, text) <= room) {
      context.fillStyle = color;
    } else {
      const fade = context.createLinearGradient(x, 0, x + room, 0);
      fade.addColorStop(Math.max(0, 1 - 32 / room), color);
      fade.addColorStop(1, "transparent");
      context.fillStyle = fade;
    }
    context.fillText(text, x, y);
  }

  private measure(context: DiagramContext, text: string): number {
    const key = `${context.font}|${text}`;
    const known = this.widths.get(key);
    if (known !== undefined) return known;
    const width = context.measureText(text).width;
    this.widths.set(key, width);
    return width;
  }
}
