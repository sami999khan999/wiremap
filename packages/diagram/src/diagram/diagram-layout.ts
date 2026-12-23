import {
  Diagram,
  type DiagramModel,
  type DiagramPlace,
  type DiagramPlaces,
} from "./diagram-model.js";

type Point = [x: number, y: number];
type Mutable = Record<string, Point>;

interface Block {
  // Where each card sits inside the block, by index.
  readonly at: Map<number, Point>;
  readonly width: number;
  readonly height: number;
}

interface Area extends Block {
  readonly list: readonly number[];
  readonly x: number;
  readonly y: number;
}

const GAP_X = 120;
const GAP_Y = 40;
const COLUMN = Diagram.WIDTH + GAP_X;
// About as wide as a screen is.
const ASPECT = 1.6;
// From this many tied cards on, those that belong together make an area of their own.
const SPLIT = 40;
const AREA = 24;
const APART = 200;

// Where each card goes: columns filled outward from the best connected one, each card beside
// what it is tied to. Hundreds of cards take milliseconds. See docs/reference/layout.md.
export class DiagramLayout {
  // Up to this many ties a layered layout is worth waiting for; past it, it takes most of a
  // minute and makes a strip too long to read.
  public static readonly LAYERED = 120;

  private constructor() {}

  public static arrange(model: DiagramModel): DiagramPlaces {
    const tied = DiagramLayout.tiedIn(model);
    return DiagramLayout.withLoose(model, tied, DiagramLayout.spread(model, tied));
  }

  // The layered places when they read better on a screen than the spread ones, else those.
  public static better(
    model: DiagramModel,
    layered: DiagramPlaces,
    spread: DiagramPlaces,
  ): DiagramPlaces {
    const tied = DiagramLayout.tiedIn(model);
    if (tied.length === 0 || tied.some((index) => !layered[DiagramLayout.idOf(model, index)]))
      return spread;
    // Layers show direction, so they win until they are a strip nobody can read whole.
    if (DiagramLayout.fits(model, tied, layered) * 1.35 <= DiagramLayout.fits(model, tied, spread))
      return spread;
    const places: Mutable = {};
    for (const index of tied) {
      const id = DiagramLayout.idOf(model, index);
      const [x, y] = layered[id] ?? [0, 0];
      places[id] = [x, y];
    }
    return DiagramLayout.withLoose(model, tied, places);
  }

  // So many cards without a place that they would crowd the ones that have one.
  public static crowded(model: DiagramModel, places: DiagramPlaces): boolean {
    const missing = model.cards.filter((card) => !places[card.id]).length;
    return missing === model.cards.length || (missing > 8 && missing * 2 > model.cards.length);
  }

  // A place for each card that has none: the free spot nearest `origin`, else nearest the first
  // card it is tied to, else under the rest. Cards that have a place keep it.
  public static placeNew(
    model: DiagramModel,
    places: DiagramPlaces,
    origin: (id: string) => DiagramPlace | undefined = () => undefined,
  ): DiagramPlaces {
    const { cards } = model;
    const placed: Mutable = {};
    for (const card of cards) {
      const at = places[card.id];
      if (at) placed[card.id] = [at[0], at[1]];
    }
    const free = (x: number, y: number, height: number) =>
      cards.every((card) => {
        const at = placed[card.id];
        return (
          !at ||
          x >= at[0] + Diagram.WIDTH + GAP_Y ||
          x + Diagram.WIDTH + GAP_Y <= at[0] ||
          y >= at[1] + card.height + GAP_Y ||
          y + height + GAP_Y <= at[1]
        );
      });

    cards.forEach((card, index) => {
      if (placed[card.id]) return;
      const beside = (model.near[index] ?? [])
        .map((other) => placed[DiagramLayout.idOf(model, other)])
        .find((at) => at !== undefined);
      const [wantX, wantY] =
        origin(card.id) ??
        (beside ? [beside[0] + COLUMN, beside[1]] : DiagramLayout.under(model, placed));
      // Rings around the wanted spot, the nearest first.
      const step = 48;
      for (let ring = 0; !placed[card.id]; ring += 1) {
        let off = Number.POSITIVE_INFINITY;
        for (let across = -ring; across <= ring; across += 1) {
          for (let down = -ring; down <= ring; down += 1) {
            if (Math.max(Math.abs(across), Math.abs(down)) !== ring) continue;
            const x = Math.round(wantX + across * step);
            const y = Math.round(wantY + down * step);
            const distance = Math.hypot(across, down);
            if (distance >= off || !free(x, y, card.height)) continue;
            off = distance;
            placed[card.id] = [x, y];
          }
        }
      }
    });
    return placed;
  }

  // An opened card is taller: what stood under it moves down, and is back once it closes.
  public static settle(model: DiagramModel, home: DiagramPlaces): DiagramPlaces {
    const settled: Mutable = {};
    const stood: { x: number; y: number; height: number }[] = [];
    const order = [...model.cards].sort((a, b) => (home[a.id]?.[1] ?? 0) - (home[b.id]?.[1] ?? 0));
    for (const card of order) {
      const [x, from] = home[card.id] ?? [0, 0];
      let y = from;
      for (let moved = true; moved; ) {
        moved = false;
        for (const other of stood) {
          // Only what grew pushes: cards somebody put close together stay so.
          const gap = other.height > Diagram.HEAD ? GAP_Y : 0;
          if (Math.abs(x - other.x) >= Diagram.WIDTH) continue;
          if (y >= other.y + other.height + gap || other.y >= y + card.height) continue;
          y = other.y + other.height + GAP_Y;
          moved = true;
        }
      }
      settled[card.id] = [x, y];
      stood.push({ x, y, height: card.height });
    }
    return settled;
  }

  private static idOf(model: DiagramModel, index: number): string {
    return model.cards[index]?.id ?? "";
  }

  private static heightAt(model: DiagramModel, index: number): number {
    return model.cards[index]?.height ?? Diagram.HEAD;
  }

  private static tiedIn(model: DiagramModel): number[] {
    return model.near.flatMap((near, index) => (near.length > 0 ? [index] : []));
  }

  private static under(model: DiagramModel, placed: Mutable): Point {
    let left = Number.POSITIVE_INFINITY;
    let bottom = 0;
    for (const card of model.cards) {
      const at = placed[card.id];
      if (!at) continue;
      left = Math.min(left, at[0]);
      bottom = Math.max(bottom, at[1] + card.height + GAP_Y);
    }
    return left === Number.POSITIVE_INFINITY ? [0, 0] : [left, bottom];
  }

  // Cards tied to nothing go under the rest, as a block of their own.
  private static withLoose(
    model: DiagramModel,
    tied: readonly number[],
    places: Mutable,
  ): DiagramPlaces {
    const loose = model.near.flatMap((near, index) => (near.length > 0 ? [] : [index]));
    let bottom = 0;
    let right = 0;
    for (const index of tied) {
      const at = places[DiagramLayout.idOf(model, index)] ?? [0, 0];
      bottom = Math.max(bottom, at[1] + DiagramLayout.heightAt(model, index) + GAP_Y * 3);
      right = Math.max(right, at[0] + Diagram.WIDTH);
    }
    const step = Diagram.WIDTH + GAP_Y;
    const tall = loose.reduce((sum, i) => sum + DiagramLayout.heightAt(model, i) + GAP_Y, 0);
    const wanted = Math.max(Math.round(right / step), Math.ceil(Math.sqrt((tall * ASPECT) / step)));
    const heights = Array<number>(Math.max(1, Math.min(loose.length, wanted))).fill(bottom);
    for (const index of loose) {
      const lowest = Math.min(...heights);
      const column = heights.indexOf(lowest);
      places[DiagramLayout.idOf(model, index)] = [column * step, lowest];
      heights[column] = lowest + DiagramLayout.heightAt(model, index) + GAP_Y;
    }
    return places;
  }

  // How large the whole of it can be seen on a screen: more is better.
  private static fits(model: DiagramModel, tied: readonly number[], places: DiagramPlaces): number {
    let [left, top] = [Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY];
    let [right, bottom] = [Number.NEGATIVE_INFINITY, Number.NEGATIVE_INFINITY];
    for (const index of tied) {
      const [x, y] = places[DiagramLayout.idOf(model, index)] ?? [0, 0];
      left = Math.min(left, x);
      top = Math.min(top, y);
      right = Math.max(right, x + Diagram.WIDTH);
      bottom = Math.max(bottom, y + DiagramLayout.heightAt(model, index));
    }
    return Math.min(ASPECT / (right - left), 1 / (bottom - top));
  }

  // Every group of tied cards on its own, then the groups side by side in rows.
  private static spread(model: DiagramModel, tied: readonly number[]): Mutable {
    if (tied.length > SPLIT) return DiagramLayout.areas(model, tied);
    const near = (index: number) => model.near[index] ?? [];
    const seen = new Set<number>();
    const blocks: Block[] = [];
    for (const root of [...tied].sort((a, b) => near(b).length - near(a).length)) {
      if (seen.has(root)) continue;
      blocks.push(DiagramLayout.block(model, DiagramLayout.walk(root, near, seen)));
    }
    const space = blocks.reduce((sum, b) => sum + (b.width + GAP_X) * (b.height + GAP_X), 0);
    const width = Math.max(...blocks.map((block) => block.width), Math.sqrt(space * ASPECT));
    const places: Mutable = {};
    let [x, y, row] = [0, 0, 0];
    for (const block of blocks.sort((a, b) => b.height - a.height)) {
      if (x > 0 && x + block.width > width) {
        x = 0;
        y += row + GAP_X;
        row = 0;
      }
      for (const [index, [left, top]] of block.at)
        places[DiagramLayout.idOf(model, index)] = [x + left, y + top];
      x += block.width + GAP_X;
      row = Math.max(row, block.height);
    }
    return places;
  }

  // Outward from `root`, the best connected neighbours first.
  private static walk(
    root: number,
    near: (index: number) => readonly number[],
    seen: Set<number>,
  ): number[] {
    const order = [root];
    seen.add(root);
    for (let head = 0; head < order.length; head += 1) {
      const next = [...near(order[head] as number)].sort((a, b) => near(b).length - near(a).length);
      for (const index of next) {
        if (seen.has(index)) continue;
        seen.add(index);
        order.push(index);
      }
    }
    return order;
  }

  // Cards that belong together, each area on its own, packed around the hubs with the areas
  // it is tied to nearby.
  private static areas(model: DiagramModel, tied: readonly number[]): Mutable {
    const near = (index: number) => model.near[index] ?? [];
    // A card that a large part of the others points at says nothing about what belongs together.
    const hubs = tied.filter((index) => near(index).length > Math.max(20, tied.length * 0.15));
    const isHub = new Set(hubs);
    const sets = DiagramLayout.gather(
      model,
      tied.filter((index) => !isHub.has(index)),
    );

    const lay = (list: readonly number[]) => {
      const inside = new Set(list);
      const own = (index: number) => near(index).filter((other) => inside.has(other));
      const order: number[] = [];
      const seen = new Set<number>();
      for (const root of [...list].sort((a, b) => own(b).length - own(a).length))
        if (!seen.has(root)) order.push(...DiagramLayout.walk(root, own, seen));
      return { list, ...DiagramLayout.block(model, order, inside) };
    };
    const blocks = sets.map(lay).sort((a, b) => b.width * b.height - a.width * a.height);
    const placed: Area[] = [];
    const where = new Map<number, Area>();
    for (const block of [...(hubs.length > 0 ? [lay(hubs)] : []), ...blocks]) {
      let [pullX, pullY, pulls] = [0, 0, 0];
      for (const index of block.list) {
        for (const other of near(index)) {
          const area = isHub.has(other) ? undefined : where.get(other);
          if (!area) continue;
          pullX += area.x + area.width / 2;
          pullY += area.y + area.height / 2;
          pulls += 1;
        }
      }
      const spot = DiagramLayout.pack(
        placed,
        block,
        pulls > 0 ? [pullX / pulls, pullY / pulls] : null,
      );
      const area: Area = { ...block, x: spot[0], y: spot[1] };
      placed.push(area);
      for (const index of block.list) where.set(index, area);
    }
    const left = Math.min(...placed.map((area) => area.x));
    const top = Math.min(...placed.map((area) => area.y));
    const places: Mutable = {};
    for (const area of placed)
      for (const [index, [x, y]] of area.at)
        places[DiagramLayout.idOf(model, index)] = [
          Math.round(area.x - left + x),
          Math.round(area.y - top + y),
        ];
    return places;
  }

  // The side of a placed area that is free, nearest the middle and nearest what it is tied to.
  private static pack(placed: readonly Area[], block: Block, pull: Point | null): Point {
    const { width, height } = block;
    if (placed.length === 0) return [-width / 2, -height / 2];
    let best: Point = [0, 0];
    let cost = Number.POSITIVE_INFINITY;
    const attempt = (x: number, y: number) => {
      const midX = x + width / 2;
      const midY = y + height / 2;
      const spent =
        Math.max((Math.abs(midX) + width / 2) / ASPECT, Math.abs(midY) + height / 2) +
        0.2 * Math.hypot(midX / ASPECT, midY) +
        (pull ? 0.35 * Math.hypot(midX - pull[0], midY - pull[1]) : 0);
      if (spent >= cost) return;
      const clear = placed.every(
        (area) =>
          x >= area.x + area.width + APART ||
          x + width + APART <= area.x ||
          y >= area.y + area.height + APART ||
          y + height + APART <= area.y,
      );
      if (!clear) return;
      cost = spent;
      best = [x, y];
    };
    for (const area of placed) {
      const right = area.x + area.width;
      const bottom = area.y + area.height;
      const above = area.y - height - APART;
      const below = bottom + APART;
      for (const x of [area.x - width - APART, right + APART])
        for (const y of [
          area.y,
          bottom - height,
          area.y + (area.height - height) / 2,
          above,
          below,
        ])
          attempt(x, y);
      for (const y of [above, below])
        for (const x of [area.x, right - width, area.x + (area.width - width) / 2]) attempt(x, y);
    }
    return best;
  }

  // Cards into sets of at most AREA: those of one group first, then small sets join the one
  // they are tied to most.
  private static gather(model: DiagramModel, rest: readonly number[]): readonly number[][] {
    const setOf = new Map<number, number>();
    const sets = new Map<number, number[]>();
    let count = 0;
    const make = (list: number[]) => {
      sets.set(count, list);
      for (const index of list) setOf.set(index, count);
      count += 1;
    };
    const groups = new Map<string, number[]>();
    for (const index of rest) {
      const group = model.cards[index]?.group ?? "";
      groups.set(group, [...(groups.get(group) ?? []), index]);
    }
    for (const list of groups.values()) {
      if (list.length <= AREA) make(list);
      else for (const index of list) make([index]);
    }

    const strongest = (id: number, list: readonly number[]): number | null => {
      const ties = new Map<number, number>();
      for (const index of list) {
        for (const other of model.near[index] ?? []) {
          const set = setOf.get(other);
          if (set === undefined || set === id) continue;
          if ((sets.get(set)?.length ?? 0) + list.length > AREA) continue;
          ties.set(set, (ties.get(set) ?? 0) + 1);
        }
      }
      let best: number | null = null;
      let most = 0;
      for (const [set, number] of ties) {
        const strength = number / Math.sqrt(sets.get(set)?.length ?? 1);
        if (strength <= most) continue;
        most = strength;
        best = set;
      }
      return best;
    };
    for (let size = 1; size < 6; size += 1) {
      for (const id of [...sets.keys()]) {
        const list = sets.get(id);
        if (list?.length !== size) continue;
        const into = strongest(id, list);
        if (into === null) continue;
        for (const index of list) setOf.set(index, into);
        sets.get(into)?.push(...list);
        sets.delete(id);
      }
    }

    // What is left over, tied to a hub alone, goes together.
    const kept = [...sets.values()].filter((list) => list.length >= 4);
    let pile: number[] = [];
    for (const list of [...sets.values()].filter((each) => each.length < 4)) {
      if (pile.length + list.length > AREA) {
        kept.push(pile);
        pile = [];
      }
      pile.push(...list);
    }
    if (pile.length > 0) kept.push(pile);
    return kept;
  }

  // One block: each card in the free spot nearest the middle of the ones it is tied to that
  // already have a place.
  private static block(
    model: DiagramModel,
    order: readonly number[],
    inside?: ReadonlySet<number>,
  ): Block {
    // By column, what is taken from top to bottom.
    const columns = new Map<number, Point[]>();
    const middles = new Map<number, Point>();
    let [low, high] = [0, 0];
    for (const index of order) {
      const height = DiagramLayout.heightAt(model, index);
      const tied = (model.near[index] ?? [])
        .filter((other) => !inside || inside.has(other))
        .map((other) => middles.get(other))
        .filter((at): at is Point => at !== undefined);
      const wantX = tied.reduce((sum, at) => sum + at[0], 0) / Math.max(1, tied.length);
      const wantY = tied.reduce((sum, at) => sum + at[1], 0) / Math.max(1, tied.length);
      let best: Point = [0, 0];
      let cost = Number.POSITIVE_INFINITY;
      for (let column = low - 1; column <= high + 1; column += 1) {
        const x = column * COLUMN;
        // A tie within one column has to loop around it, so the next column is better.
        const loops = tied.some((at) => at[0] === x) ? COLUMN * 0.8 : 0;
        const aside = Math.abs(x - wantX) + loops;
        if (aside >= cost) continue;
        const y = DiagramLayout.nearest(columns.get(column) ?? [], wantY - height / 2, height);
        const middle = y + height / 2;
        // Pulled to the middle, so the block stays about as wide as a screen is.
        const spent =
          aside + Math.abs(middle - wantY) + 0.7 * Math.max(Math.abs(x) / ASPECT, Math.abs(middle));
        if (spent >= cost) continue;
        cost = spent;
        best = [column, y];
      }
      const [column, y] = best;
      const taken = columns.get(column) ?? [];
      const next = taken.findIndex((span) => span[0] > y);
      taken.splice(next < 0 ? taken.length : next, 0, [y, y + height]);
      columns.set(column, taken);
      middles.set(index, [column * COLUMN, y + height / 2]);
      low = Math.min(low, column);
      high = Math.max(high, column);
    }

    const tops = [...middles].map(([index, [x, middle]]): [number, Point] => [
      index,
      [x, middle - DiagramLayout.heightAt(model, index) / 2],
    ]);
    const left = Math.min(...tops.map(([, at]) => at[0]));
    const top = Math.min(...tops.map(([, at]) => at[1]));
    const right = Math.max(...tops.map(([, at]) => at[0] + Diagram.WIDTH));
    const bottom = Math.max(
      ...tops.map(([index, at]) => at[1] + DiagramLayout.heightAt(model, index)),
    );
    return {
      at: new Map(tops.map(([index, at]) => [index, [at[0] - left, at[1] - top]])),
      width: right - left,
      height: bottom - top,
    };
  }

  // The free top edge nearest `want` in a column, for something `height` tall.
  private static nearest(taken: readonly Point[], want: number, height: number): number {
    let best = want;
    let off = Number.POSITIVE_INFINITY;
    for (let gap = 0; gap <= taken.length; gap += 1) {
      const from = (taken[gap - 1]?.[1] ?? Number.NEGATIVE_INFINITY) + GAP_Y;
      const to = (taken[gap]?.[0] ?? Number.POSITIVE_INFINITY) - GAP_Y - height;
      if (from > to) continue;
      const y = Math.min(to, Math.max(from, want));
      if (Math.abs(y - want) >= off) continue;
      off = Math.abs(y - want);
      best = y;
    }
    return best;
  }
}
