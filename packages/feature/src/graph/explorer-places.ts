import type { DiagramPlace, DiagramPlaces, DiagramView } from "../import.js";

export interface SavedPlaces {
  readonly places: DiagramPlaces;
  readonly view: DiagramView | null;
  // The folders that were on screen, so a view of other folders is not brought back.
  readonly folders: readonly string[];
}

// Where a viewer left each folder, kept in this browser. A blocked or full store only means
// the map is arranged again.
export class ExplorerPlaces {
  private constructor() {}

  public static read(key: string): SavedPlaces | null {
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(key) ?? "null");
      return ExplorerPlaces.isSaved(saved) ? saved : null;
    } catch {
      return null;
    }
  }

  public static write(key: string, saved: SavedPlaces): void {
    try {
      localStorage.setItem(key, JSON.stringify(saved));
    } catch {
      // Arranged again next time.
    }
  }

  // Which folders were open, and how they were grouped, when the viewer left.
  public static readOpen(
    key: string,
  ): { readonly depth: number; readonly expanded: ReadonlySet<string> } | null {
    try {
      const saved = JSON.parse(localStorage.getItem(`${key}:open`) ?? "null") as unknown;
      if (typeof saved !== "object" || saved === null) return null;
      const { depth, open } = saved as { depth?: unknown; open?: unknown };
      if (typeof depth !== "number" || !Array.isArray(open)) return null;
      const expanded = new Set(
        open.filter((id): id is string => typeof id === "string" && id !== ""),
      );
      return depth === 0 && expanded.size === 0 ? null : { depth, expanded };
    } catch {
      return null;
    }
  }

  public static writeOpen(
    key: string,
    state: { readonly depth: number; readonly open: readonly string[] },
  ): void {
    try {
      localStorage.setItem(`${key}:open`, JSON.stringify(state));
    } catch {
      // Closed again next time.
    }
  }

  // The nearest folder above one that has a place: what was inside it appears there.
  public static above(id: string, places: DiagramPlaces): DiagramPlace | undefined {
    for (let at = id.lastIndexOf("/"); at > 0; at = id.lastIndexOf("/", at - 1)) {
      const place = places[id.slice(0, at)];
      if (place) return place;
    }
    return undefined;
  }

  private static isSaved(value: unknown): value is SavedPlaces {
    if (typeof value !== "object" || value === null) return false;
    const { places, folders } = value as Partial<SavedPlaces>;
    return typeof places === "object" && places !== null && Array.isArray(folders);
  }
}
