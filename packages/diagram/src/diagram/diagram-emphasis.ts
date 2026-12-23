import type { DiagramModel, DiagramSpot } from "./diagram-model.js";

export interface DiagramEmphasisInput {
  // What is picked: a card, a row, or every card of a folder that was taken apart.
  readonly picked: readonly string[];
  // What a filter leaves out, by id.
  readonly faded: ReadonlySet<string>;
  // Light every tie the filter keeps rather than only those of what is picked.
  readonly spread: boolean;
}

// How strongly each card, row and tie is drawn. Worked out once per change, so painting a
// piece of the diagram only looks a number up.
export class DiagramEmphasis {
  public static readonly NORMAL = 0;
  public static readonly FADED = 1;
  public static readonly LINKED = 2;
  public static readonly PICKED = 3;

  private constructor(
    public readonly cards: Uint8Array,
    public readonly rows: readonly Uint8Array[],
    public readonly ties: Uint8Array,
    // Something is picked, so what is not linked to it steps back.
    public readonly focused: boolean,
  ) {}

  public static none(model: DiagramModel): DiagramEmphasis {
    return DiagramEmphasis.of(model, { picked: [], faded: new Set(), spread: false });
  }

  public static of(model: DiagramModel, input: DiagramEmphasisInput): DiagramEmphasis {
    const { NORMAL, FADED, LINKED, PICKED } = DiagramEmphasis;
    const picked = input.picked
      .map((id) => model.spots.get(id))
      .filter((spot): spot is DiagramSpot => spot !== undefined);
    const focused = picked.length > 0;
    const out = (id: string | undefined) => id !== undefined && input.faded.has(id);
    const rest = focused ? FADED : NORMAL;
    const cards = Uint8Array.from(model.cards, (card) => (out(card.id) ? FADED : rest));
    const rows = model.cards.map((card) =>
      Uint8Array.from(card.rows, (row) => (out(row.id) ? FADED : rest)),
    );
    const idAt = (card: number, row: number) =>
      row < 0 ? model.cards[card]?.id : model.cards[card]?.rows[row]?.id;
    const mine = (card: number, row: number) =>
      picked.some((spot) => spot.card === card && (spot.row < 0 || spot.row === row));
    const raise = (card: number, row: number, to: number) => {
      cards[card] = Math.max(cards[card] ?? 0, to);
      const list = rows[card];
      if (row >= 0 && list) list[row] = Math.max(list[row] ?? 0, to);
    };

    const ties = Uint8Array.from(model.ties, (tie) => {
      const dropped = out(idAt(tie.from, tie.fromRow)) || out(idAt(tie.to, tie.toRow));
      const linked = input.spread
        ? focused && !dropped
        : mine(tie.from, tie.fromRow) || mine(tie.to, tie.toRow);
      if (!linked) return dropped || focused ? FADED : NORMAL;
      // Between two rows of one card a line shows only for a picked row, or it is a tangle.
      if (tie.from === tie.to && !picked.some((spot) => spot.row >= 0)) return FADED;
      raise(tie.from, tie.fromRow, LINKED);
      raise(tie.to, tie.toRow, LINKED);
      return LINKED;
    });
    for (const spot of picked) {
      if (spot.row >= 0) {
        raise(spot.card, spot.row, PICKED);
        cards[spot.card] = LINKED;
        continue;
      }
      cards[spot.card] = PICKED;
      // A picked card's own rows are what it is: none of them steps back.
      rows[spot.card]?.forEach((state, row, list) => {
        if (state === FADED && !out(idAt(spot.card, row))) list[row] = NORMAL;
      });
    }
    return new DiagramEmphasis(cards, rows, ties, focused);
  }
}
