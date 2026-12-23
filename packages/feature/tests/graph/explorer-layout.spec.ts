import { describe, expect, it } from "vitest";
import { ExplorerLayout } from "../../src/graph/index.js";
import { Diagram } from "../../src/import.js";

const card = (id: string) => ({
  id,
  title: id,
  path: "",
  facts: "",
  tone: null,
  badge: null,
  mark: null,
  open: false,
  rows: [],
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

describe("ExplorerLayout", () => {
  it("hands ELK the folders that are tied to something, and reads their places back", () => {
    const model = Diagram.of([card("a"), card("b"), card("alone")], [tie("a", "b")]);
    const elk = ExplorerLayout.toElk(model);

    expect(elk.children?.map((child) => child.id)).toEqual(["a", "b"]);
    expect(elk.edges).toEqual([{ id: "a-b", sources: ["a"], targets: ["b"] }]);
    expect(ExplorerLayout.places({ id: "root", children: [{ id: "a", x: 5.4, y: 6.6 }] })).toEqual({
      a: [5, 7],
    });
  });
});
