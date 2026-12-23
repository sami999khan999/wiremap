import { type FileRole, FolderCut } from "../import.js";
import type { ExplorerState } from "./explorer-model.js";

// The explorer's URL parameters. Short names, because the folder list grows with every
// folder opened and the whole of it is what a shared link carries.
export interface ExplorerSearch {
  readonly depth?: number | undefined;
  readonly open?: string | undefined;
  readonly role?: string | undefined;
  readonly folder?: string | undefined;
  readonly repo?: string | undefined;
  readonly sel?: string | undefined;
  readonly impact?: boolean | undefined;
}

export class ExplorerUrl {
  private constructor() {}

  public static toState(search: ExplorerSearch): ExplorerState {
    return {
      depth: search.depth ?? ExplorerUrl.impliedDepth(search.open, search.sel),
      expanded: new Set(search.open ? search.open.split(",").filter(Boolean) : []),
      role: (search.role as FileRole | undefined) ?? null,
      folder: search.folder ?? null,
      repository: search.repo ?? null,
      selected: search.sel ?? null,
      impact: search.impact ?? false,
    };
  }

  // A link into the explorer that selects one file. The explorer opens the folders around it.
  public static select(path: string): ExplorerSearch {
    return { depth: FolderCut.AUTOMATIC, sel: path };
  }

  // Links made before folders were grouped by size name folders two deep and say no depth, so
  // open folders or a selection without one still mean two.
  private static impliedDepth(open: unknown, selected: unknown): number {
    return open || selected ? 2 : FolderCut.AUTOMATIC;
  }

  // Only what differs from the default, so an untouched explorer has a bare URL.
  public static toSearch(state: ExplorerState): ExplorerSearch {
    const implied = ExplorerUrl.impliedDepth(state.expanded.size, state.selected);
    return {
      ...(state.depth !== implied ? { depth: state.depth } : {}),
      ...(state.expanded.size > 0 ? { open: [...state.expanded].sort().join(",") } : {}),
      ...(state.role ? { role: state.role } : {}),
      ...(state.folder ? { folder: state.folder } : {}),
      ...(state.repository ? { repo: state.repository } : {}),
      ...(state.selected ? { sel: state.selected } : {}),
      ...(state.impact ? { impact: true } : {}),
    };
  }
}
