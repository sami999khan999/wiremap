// Six tones, the same six as `ui`'s RoleDot, so a card and the list beside it agree.
export type DiagramTone = "primary" | "cool" | "warm" | "success" | "warning" | "neutral";

export type DiagramLine = "plain" | "warning" | "accent";

export interface DiagramMark {
  readonly count: number;
  readonly pinned: boolean;
}

export interface DiagramRow {
  readonly id: string;
  // Its folder within the card's, `form/`, and its own name. The first goes when room is short.
  readonly lead: string;
  readonly label: string;
  readonly note: string;
  readonly tone: DiagramTone;
  readonly mark: DiagramMark | null;
  // A small number at the end: how far a change travels to get here.
  readonly badge: string | null;
}

export interface DiagramCardInput {
  readonly id: string;
  readonly title: string;
  // Where it sits, above the facts. Empty when there is nothing above it.
  readonly path: string;
  readonly facts: string;
  readonly tone: DiagramTone | null;
  readonly badge: string | null;
  readonly mark: DiagramMark | null;
  readonly open: boolean;
  readonly rows: readonly DiagramRow[];
  // Cards of one group start next to each other when there are many.
  readonly group: string;
}

export interface DiagramCard extends DiagramCardInput {
  readonly height: number;
}

export interface DiagramTieInput {
  readonly id: string;
  // The id of a card or of a row that is showing.
  readonly source: string;
  readonly target: string;
  readonly line: DiagramLine;
  readonly dashed: boolean;
  readonly count: number;
}

// Both ends as indexes: a card, and a row in it or -1 for the card itself.
export interface DiagramTie {
  readonly id: string;
  readonly from: number;
  readonly fromRow: number;
  readonly to: number;
  readonly toRow: number;
  readonly line: DiagramLine;
  readonly dashed: boolean;
  readonly count: number;
}

export interface DiagramSpot {
  readonly card: number;
  readonly row: number;
}

export interface DiagramModel {
  readonly cards: readonly DiagramCard[];
  readonly ties: readonly DiagramTie[];
  readonly spots: ReadonlyMap<string, DiagramSpot>;
  // For each card, the cards it is tied to.
  readonly near: readonly (readonly number[])[];
}

export type DiagramPlace = readonly [x: number, y: number];
export type DiagramPlaces = Readonly<Record<string, DiagramPlace>>;

// A card's measures, and the model made from what a caller wants drawn.
export class Diagram {
  public static readonly WIDTH = 280;
  public static readonly HEAD = 78;
  public static readonly ROW = 30;
  public static readonly FOOT = 8;
  public static readonly RADIUS = 12;
  public static readonly EMPTY: DiagramModel = Object.freeze({
    cards: [],
    ties: [],
    spots: new Map(),
    near: [],
  });

  private constructor() {}

  public static of(
    inputs: readonly DiagramCardInput[],
    ties: readonly DiagramTieInput[],
  ): DiagramModel {
    const spots = new Map<string, DiagramSpot>();
    const cards = inputs.map((card, index): DiagramCard => {
      card.rows.forEach((row, at) => {
        spots.set(row.id, { card: index, row: at });
      });
      spots.set(card.id, { card: index, row: -1 });
      return { ...card, height: Diagram.heightOf(card.rows.length) };
    });
    const near = cards.map(() => new Set<number>());
    const joined: DiagramTie[] = [];
    for (const tie of ties) {
      const from = spots.get(tie.source);
      const to = spots.get(tie.target);
      if (!from || !to) continue;
      const { id, line, dashed, count } = tie;
      joined.push({
        id,
        from: from.card,
        fromRow: from.row,
        to: to.card,
        toRow: to.row,
        line,
        dashed,
        count,
      });
      if (from.card === to.card) continue;
      near[from.card]?.add(to.card);
      near[to.card]?.add(from.card);
    }
    return { cards, ties: joined, spots, near: near.map((each) => [...each]) };
  }

  public static heightOf(rows: number): number {
    return Diagram.HEAD + (rows > 0 ? rows * Diagram.ROW + Diagram.FOOT : 0);
  }

  // How far down a card a line meets it: the middle of a row, or of its head.
  public static anchorOf(row: number): number {
    return row < 0 ? Diagram.HEAD / 2 : Diagram.HEAD + row * Diagram.ROW + Diagram.ROW / 2;
  }

  // The same cards all closed, which is what is arranged: opening one moves the rest aside.
  public static closed(model: DiagramModel): DiagramModel {
    return {
      ...model,
      cards: model.cards.map((card) => ({ ...card, open: false, rows: [], height: Diagram.HEAD })),
    };
  }
}
