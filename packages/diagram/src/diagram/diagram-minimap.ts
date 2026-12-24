import { Diagram, type DiagramModel } from "./diagram-model.js";
import type { DiagramColors } from "./diagram-painter.js";
import type { DiagramBox, DiagramView } from "./diagram-tiles.js";

interface Fit {
  readonly width: number;
  readonly height: number;
  readonly scale: number;
  readonly x: number;
  readonly y: number;
}

const PAD = 8;
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

// The whole diagram in a corner, with the part in view framed. Pressing it goes there.
export class DiagramMinimap {
  private cards: HTMLCanvasElement | null = null;

  public constructor(private readonly canvas: HTMLCanvasElement) {}

  public forget(): void {
    this.cards = null;
  }

  // The point of the diagram under a point of the map.
  public pointAt(x: number, y: number, box: DiagramBox): readonly [x: number, y: number] {
    const fit = this.fit(box);
    return [(x - fit.x) / fit.scale, (y - fit.y) / fit.scale];
  }

  public draw(
    model: DiagramModel,
    xs: Float64Array,
    ys: Float64Array,
    box: DiagramBox,
    view: DiagramView,
    size: { readonly width: number; readonly height: number; readonly ratio: number },
    colors: DiagramColors,
  ): void {
    const fit = this.fit(box);
    const context = this.canvas.getContext("2d");
    if (fit.width === 0 || !context) return;
    const { ratio } = size;
    if (this.canvas.width !== Math.round(fit.width * ratio)) {
      this.canvas.width = Math.round(fit.width * ratio);
      this.canvas.height = Math.round(fit.height * ratio);
      this.cards = null;
    }
    this.cards ??= this.picture(model, xs, ys, fit, ratio, colors);
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, this.canvas.width, this.canvas.height);
    context.globalAlpha = 0.55;
    context.drawImage(this.cards, 0, 0);
    context.globalAlpha = 1;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    const left = clamp(fit.x + (-view.x / view.k) * fit.scale, 1, fit.width - 1);
    const top = clamp(fit.y + (-view.y / view.k) * fit.scale, 1, fit.height - 1);
    const right = clamp(fit.x + ((size.width - view.x) / view.k) * fit.scale, 1, fit.width - 1);
    const bottom = clamp(fit.y + ((size.height - view.y) / view.k) * fit.scale, 1, fit.height - 1);
    context.beginPath();
    context.roundRect(
      left,
      top,
      Math.max(4, right - left),
      Math.max(4, bottom - top),
      Math.min(4, colors.radius),
    );
    context.fillStyle = colors.soft;
    context.fill();
    context.lineWidth = 1.5;
    context.strokeStyle = colors.primary;
    context.stroke();
  }

  private fit(box: DiagramBox): Fit {
    const width = this.canvas.clientWidth;
    const height = this.canvas.clientHeight;
    const scale = Math.min((width - PAD * 2) / box.width, (height - PAD * 2) / box.height);
    return {
      width,
      height,
      scale,
      x: (width - box.width * scale) / 2 - box.x * scale,
      y: (height - box.height * scale) / 2 - box.y * scale,
    };
  }

  private picture(
    model: DiagramModel,
    xs: Float64Array,
    ys: Float64Array,
    fit: Fit,
    ratio: number,
    colors: DiagramColors,
  ): HTMLCanvasElement {
    const canvas = document.createElement("canvas");
    canvas.width = this.canvas.width;
    canvas.height = this.canvas.height;
    const context = canvas.getContext("2d");
    if (!context) return canvas;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    model.cards.forEach((card, index) => {
      context.fillStyle = card.tone ? colors.tones[card.tone] : colors.fgMuted;
      context.fillRect(
        fit.x + (xs[index] ?? 0) * fit.scale,
        fit.y + (ys[index] ?? 0) * fit.scale,
        Math.max(2, Diagram.WIDTH * fit.scale),
        Math.max(1.5, card.height * fit.scale),
      );
    });
    return canvas;
  }
}
