import {
  Diagram,
  DiagramBoard,
  type DiagramEmphasis,
  DiagramLayout,
  type DiagramModel,
  type DiagramPlaces,
  type DiagramView,
} from "../import.js";
import { ExplorerLayout, type GraphLayouter } from "./explorer-layout.js";
import { ExplorerPlaces } from "./explorer-places.js";

export interface StageInput {
  readonly model: DiagramModel;
  readonly emphasis: DiagramEmphasis;
  // Where this view's places are kept: the project, and what is filtered out of it.
  readonly key: string;
}

export interface StageHooks {
  pick(id: string | null): void;
  open(folder: string): void;
  zoomed(scale: number): void;
  // How many folders are being arranged; 0 once they stand.
  arranging(folders: number): void;
}

const PATIENCE = 1_500;
const SETTLED = 400;

// Keeps a board showing what the explorer asks for, and each folder where the viewer left it.
// A folder that opens moves the ones under it aside; only another set of folders is arranged.
export class ExplorerStage {
  private readonly board: DiagramBoard;
  private input: StageInput | null = null;
  // Every folder's place while all are closed, including ones not on screen now.
  private home: DiagramPlaces = {};
  private key = "";
  private standing = "";
  private run = 0;
  private wanted: string | null = null;
  private saving: ReturnType<typeof setTimeout> | undefined;

  public constructor(
    canvas: HTMLCanvasElement,
    map: HTMLCanvasElement,
    worker: Worker,
    private readonly layout: GraphLayouter | undefined,
    private readonly hooks: StageHooks,
  ) {
    this.board = new DiagramBoard(canvas, map, worker, {
      pick: (id) => hooks.pick(id),
      open: (folder) => hooks.open(folder),
      moved: (places) => this.moved(places),
      viewed: (view) => this.viewed(view),
      ready: () => undefined,
    });
  }

  public destroy(): void {
    this.run += 1;
    if (this.saving !== undefined) this.save();
    this.board.destroy();
  }

  public render(input: StageInput): void {
    const before = this.input;
    this.input = input;
    if (ExplorerStage.standingOf(input) !== this.standing) {
      void this.place(input, false);
      return;
    }
    if (before?.model === input.model) this.board.emphasize(input.emphasis);
    else this.board.update(input.model, this.settled(input.model), input.emphasis);
    this.arrive();
  }

  // Puts every folder where the layout would, forgetting where it was dragged to.
  public arrange(): void {
    if (this.input) void this.place(this.input, true);
  }

  // Brings a folder or a file into view, as soon as it is there to be shown.
  public focus(id: string): void {
    this.wanted = id;
    if (this.input && ExplorerStage.standingOf(this.input) === this.standing) this.arrive();
  }

  public zoomBy(factor: number): void {
    this.board.zoomBy(factor);
  }

  public fit(): void {
    this.board.fit();
  }

  private static standingOf(input: StageInput): string {
    return [input.key, ...input.model.cards.map((card) => card.id)].join("\n");
  }

  private settled(model: DiagramModel): DiagramPlaces {
    return DiagramLayout.settle(model, this.home);
  }

  private async place(input: StageInput, fresh: boolean): Promise<void> {
    const run = ++this.run;
    const first = input.key !== this.key;
    const saved = first ? ExplorerPlaces.read(input.key) : null;
    const known = fresh ? {} : (saved?.places ?? (first ? {} : this.home));
    const closed = Diagram.closed(input.model);
    const anew = DiagramLayout.crowded(closed, known);
    if (anew) {
      this.hooks.arranging(closed.cards.length);
      const places = await this.layOut(closed);
      if (run !== this.run) return;
      this.hooks.arranging(0);
      this.home = places;
    } else {
      const above = (id: string) => ExplorerPlaces.above(id, known);
      this.home = { ...known, ...DiagramLayout.placeNew(closed, known, above) };
    }
    this.key = input.key;
    this.standing = ExplorerStage.standingOf(input);

    // What is asked for now: a file may have been picked while the folders were arranged.
    const { model, emphasis } = this.input ?? input;
    if (first) this.board.show(model, this.settled(model));
    this.board.update(model, this.settled(model), emphasis);
    const folders = model.cards.map((card) => card.id);
    const same = saved?.folders.length === folders.length;
    if (first && same && saved.view) this.board.go(saved.view, true);
    else if (first || anew) this.board.fit(first);
    this.save();
    this.arrive();
  }

  // Layers show which way the imports point, so they are waited for a moment. With many
  // connections they take too long and come out as a strip, and the folders are spread instead.
  private async layOut(closed: DiagramModel): Promise<DiagramPlaces> {
    const spread = await this.board.arrange(closed);
    if (!this.layout || closed.ties.length > DiagramLayout.LAYERED) return spread;
    const layered = this.layout(ExplorerLayout.toElk(closed))
      .then((laid) => ExplorerLayout.places(laid))
      .catch(() => null);
    const late = new Promise<null>((resolve) => setTimeout(() => resolve(null), PATIENCE));
    const places = await Promise.race([layered, late]);
    return places ? DiagramLayout.better(closed, places, spread) : spread;
  }

  private arrive(): void {
    const { input } = this;
    const wanted = this.wanted;
    if (wanted === null || !input) return;
    // A folder that was taken apart is where the first folder in it is.
    const shown = input.model.spots.has(wanted)
      ? wanted
      : input.model.cards.find((card) => card.id.startsWith(`${wanted}/`))?.id;
    if (shown === undefined) return;
    this.wanted = null;
    this.board.focus(shown);
  }

  // Only the dragged folder has a new place: the others may be standing aside for an open one.
  private moved(places: DiagramPlaces): void {
    if (!this.input) return;
    const { model, emphasis } = this.input;
    const before = this.settled(model);
    const home = { ...this.home };
    for (const [id, place] of Object.entries(places)) {
      const was = before[id];
      if (was?.[0] !== place[0] || was[1] !== place[1]) home[id] = place;
    }
    this.home = home;
    this.board.update(model, this.settled(model), emphasis);
    this.save();
  }

  private viewed(view: DiagramView): void {
    this.hooks.zoomed(view.k);
    clearTimeout(this.saving);
    this.saving = setTimeout(() => this.save(), SETTLED);
  }

  private save(): void {
    clearTimeout(this.saving);
    this.saving = undefined;
    if (!this.input || this.standing === "") return;
    ExplorerPlaces.write(this.key, {
      places: this.home,
      view: this.board.view,
      folders: this.input.model.cards.map((card) => card.id),
    });
  }
}
