import { GraphIndex } from "./graph-index.js";

export interface CutFolder {
  // Its path; "." is the files that sit in no folder.
  readonly id: string;
  // The files drawn with it: in it, and below it where no folder of its own is drawn.
  readonly files: readonly string[];
  // It holds folders and more files than read well as one list: opening it takes it apart.
  readonly deep: boolean;
}

export interface FolderCutOptions {
  // How many segments make a folder. `FolderCut.AUTOMATIC` lets the sizes decide.
  readonly depth: number;
  // The folders that are open.
  readonly open: ReadonlySet<string>;
}

interface Part {
  readonly dir: string;
  readonly files: readonly string[];
  whole: boolean;
  deep: boolean;
}

// About as many folders as can be read on one screen, and as many files as in one list.
const MOST = 36;
const LIST = 30;
const FEW = 3;

// A project's files in folders. Automatic takes the folder with the most files apart, again and
// again while there is room, so a big `src` shows its parts and a small `docs` stays one.
export class FolderCut {
  public static readonly AUTOMATIC = 0;

  private readonly owners: ReadonlyMap<string, string>;

  private constructor(
    public readonly folders: readonly CutFolder[],
    // The folders that are open and so were taken apart into the ones below them.
    public readonly split: ReadonlySet<string>,
  ) {
    this.owners = new Map(
      folders.flatMap((folder) => folder.files.map((path) => [path, folder.id] as const)),
    );
  }

  public static of(paths: readonly string[], options: FolderCutOptions): FolderCut {
    return options.depth === FolderCut.AUTOMATIC
      ? FolderCut.automatic(paths, options.open)
      : FolderCut.fixed(paths, options.depth, options.open);
  }

  // The folders to open for a file to show: each big one around it, then its own.
  public static opening(
    paths: readonly string[],
    options: FolderCutOptions,
    file: string,
  ): ReadonlySet<string> {
    const open = new Set(options.open);
    for (;;) {
      const folder = FolderCut.of(paths, { depth: options.depth, open }).folderOf(file);
      if (folder === null || open.has(folder)) return open;
      open.add(folder);
    }
  }

  // The end of each folder's path that tells it from the others: `web` for `apps/web`, and
  // `web/src` where another folder is called `src` too.
  public names(): ReadonlyMap<string, string> {
    const endOf = (id: string, length: number) => id.split("/").slice(-length).join("/");
    const names = new Map<string, string>();
    let left = this.folders.map((folder) => folder.id);
    for (let length = 1; left.length > 0; length += 1) {
      const seen = new Map<string, number>();
      for (const { id } of this.folders) {
        const end = endOf(id, length);
        seen.set(end, (seen.get(end) ?? 0) + 1);
      }
      left = left.filter((id) => {
        const end = endOf(id, length);
        if ((seen.get(end) ?? 0) > 1 && end !== id) return true;
        names.set(id, end);
        return false;
      });
    }
    return names;
  }

  public folderOf(path: string): string | null {
    return this.owners.get(path) ?? null;
  }

  // The nearest open folder around one, which closing brings back whole.
  public around(folder: string): string | null {
    const above = [...this.split].filter((dir) => dir === folder || folder.startsWith(`${dir}/`));
    return above.sort((a, b) => b.length - a.length)[0] ?? null;
  }

  private static fixed(
    paths: readonly string[],
    depth: number,
    open: ReadonlySet<string>,
  ): FolderCut {
    const folders = new Map<string, string[]>();
    for (const path of paths) {
      const folder = GraphIndex.folderOf(path, depth);
      const files = folders.get(folder);
      if (files) files.push(path);
      else folders.set(folder, [path]);
    }
    const split = new Set<string>();
    const parts = [...folders].map(([dir, files]) => FolderCut.closed(dir, files));
    for (;;) {
      const next = parts.find((part) => part.deep && open.has(part.dir));
      if (!next) break;
      split.add(next.dir);
      let dir = next.dir;
      let { own, below } = FolderCut.inside(next);
      // A folder that only holds one other folder is not a step worth taking.
      while (own.length === 0 && below.size === 1) {
        [dir = dir] = below.keys();
        ({ own, below } = FolderCut.inside({ ...next, dir }));
      }
      const rest = own.length > 0 ? [{ dir, files: own, whole: true, deep: false }] : [];
      const apart = [...below].map(([id, files]) => FolderCut.closed(id, files));
      parts.splice(parts.indexOf(next), 1, ...rest, ...apart);
    }
    return FolderCut.made(parts, split);
  }

  private static closed(dir: string, files: readonly string[]): Part {
    const part = { dir, files, whole: true, deep: false };
    part.deep = files.length > LIST && FolderCut.inside(part).below.size > 0;
    return part;
  }

  private static made(parts: readonly Part[], split: ReadonlySet<string>): FolderCut {
    return new FolderCut(
      parts
        .filter((part) => part.files.length > 0)
        .map(({ dir, files, deep }) => ({ id: dir === "" ? "." : dir, files, deep })),
      split,
    );
  }

  private static automatic(paths: readonly string[], open: ReadonlySet<string>): FolderCut {
    const parts: Part[] = [{ dir: "", files: paths, whole: false, deep: false }];
    const split = new Set<string>();
    // Folders that are only there because one was opened do not use up the room.
    let extra = 0;
    for (;;) {
      const next = FolderCut.next(parts, open);
      if (!next) break;
      const asked = next.deep;
      const { own, below } = FolderCut.inside(next);
      const more = below.size + (own.length > 0 ? 1 : 0) - 1;
      const full = !asked && next.dir !== "" && parts.length - extra + more > MOST;
      if (below.size === 0 || full) {
        next.whole = true;
        next.deep = below.size > 0 && next.files.length > LIST;
        continue;
      }
      if (asked) {
        extra += more;
        split.add(next.dir);
      }
      const rest = own.length > 0 ? [{ dir: next.dir, files: own, whole: true, deep: false }] : [];
      const apart = [...below].map(([dir, files]) => ({ dir, files, whole: false, deep: false }));
      parts.splice(parts.indexOf(next), 1, ...rest, ...apart);
    }
    return FolderCut.made(parts, split);
  }

  // The biggest folder that may still be taken apart, then one that was opened.
  private static next(parts: readonly Part[], open: ReadonlySet<string>): Part | undefined {
    let biggest: Part | undefined;
    for (const part of parts) {
      if (part.whole || (part.files.length <= FEW && part.dir !== "")) continue;
      if (!biggest || part.files.length > biggest.files.length) biggest = part;
    }
    return biggest ?? parts.find((part) => part.deep && open.has(part.dir));
  }

  private static inside(part: Part): { own: string[]; below: Map<string, string[]> } {
    const start = part.dir === "" ? 0 : part.dir.length + 1;
    const own: string[] = [];
    const below = new Map<string, string[]>();
    for (const path of part.files) {
      const end = path.indexOf("/", start);
      const dir = path.slice(0, Math.max(0, end));
      const files = below.get(dir);
      if (end < 0) own.push(path);
      else if (files) files.push(path);
      else below.set(dir, [path]);
    }
    return { own, below };
  }
}
