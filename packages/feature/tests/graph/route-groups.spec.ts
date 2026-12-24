import type { GraphDocument } from "@loadbearing/contracts";
import { describe, expect, it } from "vitest";
import { RouteGroups } from "../../src/graph/route-groups.js";

const routes = (...paths: string[]): GraphDocument["routes"] =>
  paths.map((path) => ({
    id: `GET ${path}`,
    method: "GET" as const,
    path,
    file: "a.ts",
    line: 1,
    framework: "nextjs" as const,
    guards: [],
    source: "static" as const,
  }));
const under = (prefix: string, count: number) =>
  Array.from({ length: count }, (_, n) => `${prefix}/p${n}`);
const shape = (paths: string[]) =>
  RouteGroups.of(routes(...paths)).map((group) => [group.prefix, group.routes.length]);

describe("RouteGroups", () => {
  it("leaves a short list whole", () => {
    expect(shape(["/a/b", "/c", "/d"])).toEqual([["/", 3]]);
  });

  it("takes a long one apart by path, and a long part again", () => {
    expect(
      shape([
        "/:slug",
        "/dashboard",
        ...under("/dashboard/cms", 9),
        ...under("/dashboard/chat", 4),
      ]),
    ).toEqual([
      ["/dashboard", 1],
      ["/dashboard/chat", 4],
      ["/dashboard/cms", 9],
      ["/", 1],
    ]);
  });

  it("goes below what every route shares", () => {
    expect(shape([...under("/api/v1/users", 7), ...under("/api/v1/posts", 7)])).toEqual([
      ["/api/v1/posts", 7],
      ["/api/v1/users", 7],
    ]);
  });

  it("keeps a flat list whole and loses no route", () => {
    expect(shape(under("", 40))).toEqual([["/", 40]]);
  });

  it("names a route under its heading without the shared part", () => {
    const [route] = routes("/dashboard/cms");
    if (!route) throw new Error("no route");
    expect(RouteGroups.within(route, "/dashboard")).toBe("/cms");
    expect(RouteGroups.within(route, "/dashboard/cms")).toBe("/dashboard/cms");
    expect(RouteGroups.within(route, "/")).toBe("/dashboard/cms");
  });
});
