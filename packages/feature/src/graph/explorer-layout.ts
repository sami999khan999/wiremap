import type { DiagramModel, DiagramPlaces, ElkNode } from "../import.js";
import { Diagram } from "../import.js";

// Lays an ELK graph out. The app hands one in that runs ELK in a web worker.
export type GraphLayouter = (graph: ElkNode) => Promise<ElkNode>;

// The closed folders as an ELK graph and back: layers from left to right, in the direction
// the imports point.
export class ExplorerLayout {
  private constructor() {}

  public static toElk(model: DiagramModel): ElkNode {
    return {
      id: "root",
      layoutOptions: {
        "elk.algorithm": "layered",
        "elk.direction": "RIGHT",
        "elk.layered.spacing.baseValue": "44",
        "elk.spacing.componentComponent": "80",
        "elk.layered.spacing.nodeNodeBetweenLayers": "130",
        "elk.layered.mergeEdges": "true",
        "elk.layered.nodePlacement.strategy": "BRANDES_KOEPF",
      },
      children: model.cards
        .filter((_, index) => (model.near[index]?.length ?? 0) > 0)
        .map((card) => ({ id: card.id, width: Diagram.WIDTH, height: Diagram.HEAD })),
      edges: model.ties
        .filter((tie) => tie.from !== tie.to)
        .map((tie) => ({
          id: tie.id,
          sources: [model.cards[tie.from]?.id ?? ""],
          targets: [model.cards[tie.to]?.id ?? ""],
        })),
    };
  }

  public static places(laid: ElkNode): DiagramPlaces {
    return Object.fromEntries(
      (laid.children ?? []).map((child) => [
        child.id,
        [Math.round(child.x ?? 0), Math.round(child.y ?? 0)] as const,
      ]),
    );
  }
}
