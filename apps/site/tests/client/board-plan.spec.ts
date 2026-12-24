import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CHANGED, NODES, reachOf, TIES } from "../../src/client/board-plan.js";

interface Reading {
  readonly files: readonly { readonly path: string }[];
  readonly edges: readonly { readonly from: string; readonly to: string }[];
}

const reading = JSON.parse(readFileSync("public/demo/graph.json", "utf8")) as Reading;

describe("the board at the top of the page", () => {
  it("shows files the sample shop has, with every import between them", () => {
    const shown = new Set(NODES.map((node) => node.path));
    const real = reading.edges
      .filter((edge) => shown.has(edge.from) && shown.has(edge.to))
      .map((edge) => `${edge.from} > ${edge.to}`);
    expect(TIES.map((tie) => tie.join(" > ")).sort()).toEqual(real.sort());
    for (const path of shown) expect(reading.files.some((file) => file.path === path)).toBe(true);
  });

  it("reaches what the page says a change to cart.ts reaches", () => {
    const reached = [...reachOf(CHANGED).keys()].filter((path) => path !== CHANGED);
    expect(reached).toHaveLength(5);
    expect(reached.filter((path) => path.startsWith("app/"))).toHaveLength(3);
  });
});
