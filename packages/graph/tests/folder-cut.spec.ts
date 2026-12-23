import { describe, expect, it } from "vitest";
import { FolderCut } from "../src/index.js";

const many = (dir: string, count: number) =>
  Array.from({ length: count }, (_, i) => `${dir}/f${i}.ts`);
const cut = (paths: readonly string[], depth = 0, open: readonly string[] = []) =>
  FolderCut.of(paths, { depth, open: new Set(open) });
const ids = (each: FolderCut) => each.folders.map((folder) => folder.id).sort();

describe("FolderCut", () => {
  it("takes the big folders apart and leaves a small one whole", () => {
    const paths = [...many("src/a", 20), ...many("src/b", 20), "docs/x/one.md", "docs/two.md"];

    expect(ids(cut(paths))).toEqual(["docs", "src/a", "src/b"]);
  });

  it("puts files that sit in no folder under a dot", () => {
    expect(cut(["main.ts", ...many("src/a", 9)]).folderOf("main.ts")).toBe(".");
  });

  it("stops at about a screen of folders", () => {
    const paths = Array.from({ length: 90 }, (_, i) => many(`src/m${i}`, 5)).flat();

    expect(cut(paths).folders.length).toBeLessThanOrEqual(36);
  });

  it("groups two folders deep when asked, and opens a big one into its parts", () => {
    const paths = [...many("packages/ui/src/form", 30), ...many("packages/ui/src/list", 30)];
    const closed = cut(paths, 2);
    const open = cut(paths, 2, ["packages/ui"]);

    expect(closed.folders).toMatchObject([{ id: "packages/ui", deep: true }]);
    expect(ids(open)).toEqual(["packages/ui/src/form", "packages/ui/src/list"]);
    expect(open.around("packages/ui/src/form")).toBe("packages/ui");
  });

  it("lists a small folder's files instead of taking it apart", () => {
    const open = cut(["app/users/a.ts", "app/users/form/b.ts"], 2, ["app/users"]);

    expect(open.folders).toMatchObject([{ id: "app/users", deep: false }]);
  });

  it("opens every folder around a file until the file shows", () => {
    const paths = [...many("packages/ui/src/form", 40), ...many("packages/ui/src/list", 40)];
    const file = "packages/ui/src/form/f1.ts";
    const open = FolderCut.opening(paths, { depth: 2, open: new Set() }, file);

    expect([...open]).toEqual(["packages/ui", "packages/ui/src/form"]);
  });

  it("names a folder by as much of its path as tells it apart", () => {
    const names = cut([
      ...many("a/ui/src", 9),
      ...many("b/web/src", 9),
      ...many("c/api", 9),
    ]).names();

    expect([...names.values()].sort()).toEqual(["api", "ui/src", "web/src"]);
  });
});
