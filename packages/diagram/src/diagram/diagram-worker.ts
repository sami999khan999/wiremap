import type { DiagramEmphasis } from "./diagram-emphasis.js";
import { DiagramLayout } from "./diagram-layout.js";
import type { DiagramModel, DiagramPlaces } from "./diagram-model.js";
import {
  type DiagramColors,
  DiagramPainter,
  type DiagramPiece,
  type DiagramScene,
} from "./diagram-painter.js";

export type DiagramRequest =
  | { readonly type: "model"; readonly model: DiagramModel }
  | ({ readonly type: "scene" } & Omit<DiagramScene, "model">)
  | ({ readonly type: "piece"; readonly id: number } & DiagramPiece)
  | { readonly type: "arrange"; readonly id: number; readonly model: DiagramModel };

export interface DiagramReply {
  readonly id: number;
  readonly image?: ImageBitmap;
  readonly places?: DiagramPlaces;
  readonly failed?: string;
}

// The part of a worker's global scope this needs, so the package names no worker library.
export interface DiagramWorkerScope {
  onmessage: ((event: MessageEvent<DiagramRequest>) => void) | null;
  postMessage(message: DiagramReply, transfer: Transferable[]): void;
}

// The worker's half: it arranges the cards and paints pieces of the diagram, so neither ever
// holds up a frame of the page. An app's worker file only calls `DiagramWorker.serve(self)`.
export class DiagramWorker {
  private readonly painter = new DiagramPainter();
  private readonly canvas = new OffscreenCanvas(1, 1);
  // Painted by the processor: on the graphics card it would share the page's.
  private readonly context = this.canvas.getContext("2d", {
    alpha: false,
    willReadFrequently: true,
  });
  private model: DiagramModel | null = null;
  private scene: {
    readonly xs: Float64Array;
    readonly ys: Float64Array;
    readonly emphasis: DiagramEmphasis;
    readonly colors: DiagramColors;
    readonly held: number;
  } | null = null;

  private constructor(private readonly scope: DiagramWorkerScope) {}

  // `fonts` settles when the page's fonts are in this worker too, which has a set of its own.
  // Nothing is painted before that, or a name would be measured in one font and drawn in another.
  public static serve(
    scope: DiagramWorkerScope,
    fonts: Promise<unknown> = Promise.resolve(),
  ): void {
    const worker = new DiagramWorker(scope);
    const ready = fonts.catch(() => undefined);
    scope.onmessage = (event) => void ready.then(() => worker.take(event.data));
  }

  private take(request: DiagramRequest): void {
    if (request.type === "model") {
      this.painter.forget();
      this.model = request.model;
      return;
    }
    if (request.type === "scene") {
      const { xs, ys, emphasis, colors, held } = request;
      if (this.scene?.colors.sans !== colors.sans) this.painter.forget();
      this.scene = { xs, ys, emphasis, colors, held };
      return;
    }
    const { id } = request;
    try {
      if (request.type === "arrange")
        this.scope.postMessage({ id, places: DiagramLayout.arrange(request.model) }, []);
      else this.piece(id, request);
    } catch (error) {
      this.scope.postMessage({ id, failed: error instanceof Error ? error.message : "" }, []);
    }
  }

  private piece(id: number, piece: DiagramPiece): void {
    if (!this.model || !this.scene || !this.context) {
      this.scope.postMessage({ id }, []);
      return;
    }
    if (this.canvas.width !== piece.width) this.canvas.width = piece.width;
    if (this.canvas.height !== piece.height) this.canvas.height = piece.height;
    this.painter.paint(this.context, { model: this.model, ...this.scene }, piece);
    const image = this.canvas.transferToImageBitmap();
    this.scope.postMessage({ id, image }, [image]);
  }
}
