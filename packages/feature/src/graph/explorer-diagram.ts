import type { CommentMark } from "../comment/index.js";
import {
  Diagram,
  type DiagramCardInput,
  DiagramEmphasis,
  type DiagramLine,
  type DiagramModel,
  type DiagramRow,
  type EdgeKind,
} from "../import.js";
import type { ExplorerView, ViewNode } from "./explorer-model.js";
import { RoleTones } from "./role-tone.js";

export interface ExplorerDiagramCopy {
  // `12 files · in 3 · out 4` for a folder, and `in 3 · out 4` for a file.
  readonly folder: (node: ViewNode) => string;
  readonly file: (node: ViewNode) => string;
  // What the files that sit in no folder are called.
  readonly root: string;
}

const LINES: Readonly<Partial<Record<EdgeKind, DiagramLine>>> = Object.freeze({
  inject: "warning",
  api: "accent",
});

// The explorer's view as a diagram draws it: a folder is a card, the files of an open folder
// are its rows, and a line points from the file that imports to the one that is imported.
export class ExplorerDiagram {
  private constructor() {}

  public static model(
    view: ExplorerView,
    marks: ReadonlyMap<string, CommentMark> | undefined,
    copy: ExplorerDiagramCopy,
  ): DiagramModel {
    const markOf = (id: string) => {
      const mark = marks?.get(id);
      return mark && (mark.count > 0 || mark.pinned) ? mark : null;
    };
    const rows = new Map<string, DiagramRow[]>();
    for (const node of view.nodes) {
      if (node.kind !== "file" || node.parent === null) continue;
      const list = rows.get(node.parent) ?? [];
      list.push({
        id: node.id,
        lead: node.lead,
        label: node.label,
        note: copy.file(node),
        tone: node.role ? RoleTones.of(node.role) : "neutral",
        mark: markOf(node.id),
        badge: node.impactDepth ? String(node.impactDepth) : null,
      });
      rows.set(node.parent, list);
    }
    const names = view.cut.names();
    const cards = view.nodes
      .filter((node) => node.kind === "folder")
      .map((node): DiagramCardInput => {
        const name = names.get(node.id) ?? node.id;
        const path = node.id.slice(0, node.id.length - name.length);
        return {
          id: node.id,
          title: node.id === "." ? copy.root : name,
          path,
          facts: copy.folder(node),
          tone: node.badge ? RoleTones.of(node.badge) : null,
          badge: node.badge,
          mark: markOf(node.id),
          open: node.expanded,
          rows: rows.get(node.id) ?? [],
          group: node.id.slice(0, node.id.lastIndexOf("/") + 1),
        };
      });
    return Diagram.of(
      cards,
      view.edges.map((edge) => ({
        id: edge.id,
        source: edge.source,
        target: edge.target,
        line: LINES[edge.kind] ?? "plain",
        dashed: !edge.certain,
        count: edge.count,
      })),
    );
  }

  // What stands out: the selection with what it is tied to, or under "Show impact" all that a
  // change to it reaches. What a filter leaves out steps back.
  public static emphasis(
    model: DiagramModel,
    view: ExplorerView,
    selected: string | null,
    impact: boolean,
  ): DiagramEmphasis {
    return DiagramEmphasis.of(model, {
      picked: selected === null ? [] : ExplorerDiagram.shown(model, view, selected),
      faded: new Set(view.nodes.filter((node) => node.dimmed).map((node) => node.id)),
      spread: impact,
    });
  }

  // Where a selection is drawn: itself, the closed folder it is in, or the folders it became.
  private static shown(
    model: DiagramModel,
    view: ExplorerView,
    selected: string,
  ): readonly string[] {
    if (view.cut.split.has(selected))
      return model.cards
        .map((card) => card.id)
        .filter((id) => id === selected || id.startsWith(`${selected}/`));
    if (model.spots.has(selected)) return [selected];
    const folder = view.cut.folderOf(selected);
    return folder === null ? [] : [folder];
  }
}
