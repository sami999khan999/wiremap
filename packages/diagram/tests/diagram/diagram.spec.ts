import { describe, expect, it } from "vitest";
import {
  Diagram,
  type DiagramCardInput,
  DiagramEmphasis,
  DiagramLayout,
  type DiagramModel,
  type DiagramPlaces,
} from "../../src/index.js";

const row = (id: string) => ({
  id,
  lead: "",
  label: id,
  note: "",
  tone: "neutral" as const,
  mark: null,
  badge: null,
});
const card = (id: string, rows: readonly string[] = []): DiagramCardInput => ({
  id,
  title: id,
  path: "",
  facts: "",
  tone: null,
  badge: null,
  mark: null,
  open: rows.length > 0,
  rows: rows.map(row),
  group: "",
});
const tie = (source: string, target: string) => ({
  id: `${source}-${target}`,
  source,
  target,
  line: "plain" as const,
  dashed: false,
  count: 1,
});
const overlaps = (model: DiagramModel, places: DiagramPlaces) =>
  model.cards.filter((a, i) =>
    model.cards.some((b, j) => {
      const [at, other] = [places[a.id], places[b.id]];
      if (j <= i || !at || !other) return false;
      const apart =
        Math.abs(at[0] - other[0]) >= Diagram.WIDTH ||
        at[1] >= other[1] + b.height ||
        other[1] >= at[1] + a.height;
      return !apart;
    }),
  ).length;

describe("Diagram", () => {
  it("joins ties to cards and rows, and drops one whose end is not drawn", () => {
    const model = Diagram.of([card("a", ["a/1"]), card("b")], [tie("a/1", "b"), tie("a", "gone")]);

    expect(model.ties).toMatchObject([{ from: 0, fromRow: 0, to: 1, toRow: -1 }]);
    expect(model.near).toEqual([[1], [0]]);
    expect(model.cards.map((each) => each.height)).toEqual([
      Diagram.HEAD + Diagram.ROW + Diagram.FOOT,
      Diagram.HEAD,
    ]);
  });
});

describe("DiagramEmphasis", () => {
  const { NORMAL, FADED, LINKED, PICKED } = DiagramEmphasis;
  const model = Diagram.of(
    [card("a", ["a/1", "a/2"]), card("b"), card("c")],
    [tie("a/1", "b"), tie("b", "c"), tie("a/1", "a/2")],
  );
  const of = (picked: readonly string[], faded: readonly string[] = [], spread = false) =>
    DiagramEmphasis.of(model, { picked, faded: new Set(faded), spread });

  it("draws everything alike until something is picked or filtered out", () => {
    expect([...DiagramEmphasis.none(model).cards]).toEqual([NORMAL, NORMAL, NORMAL]);
    expect([...of([], ["c"]).cards]).toEqual([NORMAL, NORMAL, FADED]);
  });

  it("lifts what a picked row is tied to, and steps the rest back", () => {
    const picked = of(["a/1"]);

    expect([...picked.cards]).toEqual([LINKED, LINKED, FADED]);
    expect([...(picked.rows[0] ?? [])]).toEqual([PICKED, LINKED]);
    expect([...picked.ties]).toEqual([LINKED, FADED, LINKED]);
  });

  it("keeps the ties inside a picked card back, where they would be a tangle", () => {
    expect([...of(["a"]).ties]).toEqual([LINKED, FADED, FADED]);
  });

  it("follows every tie a spread keeps, not only those of what is picked", () => {
    expect([...of(["a/1"], [], true).ties]).toEqual([LINKED, LINKED, LINKED]);
    expect([...of(["a/1"], ["c"], true).ties]).toEqual([LINKED, FADED, LINKED]);
  });
});

describe("DiagramLayout", () => {
  const chain = (count: number) =>
    Diagram.of(
      Array.from({ length: count }, (_, i) => card(`c${i}`)),
      Array.from({ length: count - 1 }, (_, i) => tie(`c${i}`, `c${(i * 7) % (i + 1)}`)),
    );

  it("places every card once, none over another, small and large", () => {
    for (const count of [1, 2, 12, 60, 300]) {
      const model = chain(count);
      const places = DiagramLayout.arrange(model);

      expect(Object.keys(places)).toHaveLength(count);
      expect(overlaps(model, places)).toBe(0);
    }
  });

  it("moves what is under an opened card down, and nothing else", () => {
    const home = { a: [0, 0], b: [0, 118], c: [400, 118] } as const;
    const open = Diagram.of([card("a", ["1", "2", "3"]), card("b"), card("c")], []);
    const settled = DiagramLayout.settle(open, home);

    expect(settled).toEqual({ a: [0, 0], b: [0, Diagram.heightOf(3) + 40], c: [400, 118] });
    expect(DiagramLayout.settle(Diagram.closed(open), home)).toEqual({ ...home });
  });

  it("puts a new card in the free spot nearest where it came from", () => {
    const model = Diagram.of([card("a"), card("new")], []);
    const places = DiagramLayout.placeNew(model, { a: [0, 0] }, () => [10, 10]);

    const down = Object.values(places).map(([, y]) => Math.abs(y));

    expect(places).toMatchObject({ a: [0, 0] });
    expect(overlaps(model, places)).toBe(0);
    expect(Math.max(...down)).toBeLessThan(200);
  });

  it("arranges again only when many cards are new", () => {
    const model = chain(20);
    const known = Object.fromEntries(model.cards.map((each) => [each.id, [0, 0] as const]));
    const { c0: _, ...most } = known;

    expect(DiagramLayout.crowded(model, most)).toBe(false);
    expect(DiagramLayout.crowded(model, {})).toBe(true);
  });
});
