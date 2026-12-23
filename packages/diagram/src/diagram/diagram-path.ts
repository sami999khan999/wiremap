import { Diagram, type DiagramTie } from "./diagram-model.js";

// Where a tie runs: its two ends, the bends between them, and which way it leaves each end.
export interface DiagramCurve {
  readonly startX: number;
  readonly startY: number;
  readonly bendStart: number;
  readonly bendEnd: number;
  readonly endX: number;
  readonly endY: number;
  // +1 when the line meets the right side of the card it ends at, -1 for the left.
  readonly side: 1 | -1;
}

export type DiagramContext = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

// The lines, shared by the painter in the worker and the page's own highlight over it, so the
// two can never draw the same tie in two places.
export class DiagramPath {
  private constructor() {}

  public static curve(tie: DiagramTie, xs: ArrayLike<number>, ys: ArrayLike<number>): DiagramCurve {
    const fromX = xs[tie.from] ?? 0;
    const toX = xs[tie.to] ?? 0;
    const startY = (ys[tie.from] ?? 0) + Diagram.anchorOf(tie.fromRow);
    const endY = (ys[tie.to] ?? 0) + Diagram.anchorOf(tie.toRow);
    // Facing sides when the cards stand apart; both right sides when one is above the other.
    const ahead = fromX + Diagram.WIDTH < toX;
    const behind = toX + Diagram.WIDTH < fromX;
    const leave = behind ? -1 : 1;
    const side = ahead ? -1 : 1;
    const startX = leave > 0 ? fromX + Diagram.WIDTH : fromX;
    const endX = side > 0 ? toX + Diagram.WIDTH : toX;
    const bend = Math.min(220, Math.max(44, Math.abs(endX - startX) * 0.5));
    return {
      startX,
      startY,
      bendStart: startX + leave * bend,
      bendEnd: endX + side * bend,
      endX,
      endY,
      side,
    };
  }

  public static outside(
    curve: DiagramCurve,
    left: number,
    top: number,
    right: number,
    bottom: number,
  ): boolean {
    return (
      Math.max(curve.startX, curve.bendStart, curve.bendEnd, curve.endX) < left ||
      Math.min(curve.startX, curve.bendStart, curve.bendEnd, curve.endX) > right ||
      Math.max(curve.startY, curve.endY) + 6 < top ||
      Math.min(curve.startY, curve.endY) - 6 > bottom
    );
  }

  public static line(context: DiagramContext, curve: DiagramCurve): void {
    context.moveTo(curve.startX, curve.startY);
    context.bezierCurveTo(
      curve.bendStart,
      curve.startY,
      curve.bendEnd,
      curve.endY,
      curve.endX,
      curve.endY,
    );
  }

  // A closed arrow at the file that is used, `size` long.
  public static head(context: DiagramContext, curve: DiagramCurve, size: number): void {
    context.moveTo(curve.endX, curve.endY);
    context.lineTo(curve.endX + curve.side * size, curve.endY - size * 0.55);
    context.lineTo(curve.endX + curve.side * size, curve.endY + size * 0.55);
    context.closePath();
  }
}
