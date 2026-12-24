// The diagram at the top of the page: part of the sample shop, laid out on a grid by hand.
// Pure, because the build writes its HTML and the browser lights it.
export interface BoardNode {
  readonly path: string;
  readonly name: string;
  readonly note: string;
  readonly tone: "route" | "part" | "lib";
  readonly column: number;
  readonly row: number;
}

const node = (
  path: string,
  name: string,
  note: string,
  tone: BoardNode["tone"],
  column: number,
  row: number,
): BoardNode => ({ path, name, note, tone, column, row });

export const NODES: readonly BoardNode[] = [
  node("app/page.tsx", "/", "app/page.tsx", "route", 0, 0),
  node("app/products/[id]/page.tsx", "/products/[id]", "app/products/[id]", "route", 0, 1),
  node("app/cart/page.tsx", "/cart", "app/cart", "route", 0, 2),
  node("app/api/checkout/route.ts", "/api/checkout", "app/api/checkout", "route", 0, 3),
  node("components/product-card.tsx", "product-card", "components", "part", 1, 0),
  node("components/add-to-cart.tsx", "add-to-cart", "components", "part", 1, 1),
  node("components/cart-list.tsx", "cart-list", "components", "part", 1, 2),
  node("lib/cart.ts", "cart.ts", "lib", "lib", 2, 2),
];

// Who imports whom.
export const TIES: readonly (readonly [string, string])[] = [
  ["app/page.tsx", "components/product-card.tsx"],
  ["app/products/[id]/page.tsx", "components/product-card.tsx"],
  ["app/products/[id]/page.tsx", "components/add-to-cart.tsx"],
  ["app/cart/page.tsx", "components/cart-list.tsx"],
  ["app/api/checkout/route.ts", "lib/cart.ts"],
  ["components/add-to-cart.tsx", "lib/cart.ts"],
  ["components/cart-list.tsx", "lib/cart.ts"],
];

// The file the page's own story changes.
export const CHANGED = "lib/cart.ts";

export const WIDTH = 860;
export const HEIGHT = 580;
const CARD = { width: 204, height: 88 };
const CORNER = 14;

const at = ({ column, row }: BoardNode): { readonly x: number; readonly y: number } => ({
  x: 46 + column * 282,
  y: 40 + row * 137,
});
const nodeOf = (path: string): BoardNode => {
  const found = NODES.find((each) => each.path === path);
  if (!found) throw new Error(`${path} is not on the board`);
  return found;
};

// A tie as a circuit trace: along the row, a cut corner, and up or down just before its end.
const trace = (from: BoardNode, to: BoardNode): string => {
  const start = { x: at(from).x + CARD.width, y: at(from).y + CARD.height / 2 };
  const end = { x: at(to).x, y: at(to).y + CARD.height / 2 };
  if (start.y === end.y) return `M${start.x} ${start.y}H${end.x}`;
  const lane = end.x - 40;
  const down = Math.sign(end.y - start.y) * CORNER;
  return `M${start.x} ${start.y}H${lane - CORNER}L${lane} ${start.y + down}V${end.y - down}L${lane + CORNER} ${end.y}H${end.x}`;
};

// How many imports away each file is that a change to `path` reaches; `path` itself is 0.
export const reachOf = (path: string): ReadonlyMap<string, number> => {
  const found = new Map([[path, 0]]);
  for (const [reached, distance] of found)
    for (const [from, to] of TIES)
      if (to === reached && !found.has(from)) found.set(from, distance + 1);
  return found;
};

export const boardHtml = (): string => {
  const wires = TIES.map(([from, to], index) => {
    const d = trace(nodeOf(from), nodeOf(to));
    return `<g class="tie" data-from="${from}" data-to="${to}" style="--n:${index}"><path class="tie-line" d="${d}"/><path class="tie-pulse" pathLength="100" d="${d}"/><path class="tie-glow" pathLength="100" d="${d}"/><path class="tie-lit" pathLength="100" d="${d}"/></g>`;
  }).join("");
  const blocks = NODES.map((each, index) => {
    const { x, y } = at(each);
    const place = `--x:${x}px;--y:${y}px;--n:${index}`;
    return `<i class="node-foot" data-foot="${each.path}" style="${place}"></i><div class="node" role="button" tabindex="0" aria-label="${each.path}: show what a change to it reaches" data-node="${each.path}" data-tone="${each.tone}" style="${place}"><i class="node-south"></i><i class="node-west"></i><span class="node-face"><b>${each.name}</b><small>${each.note}</small></span></div>`;
  }).join("");
  return `<i class="sheet" style="--s:2"></i><i class="sheet" style="--s:1"></i><i class="slab-south"></i><i class="slab-west"></i><div class="slab"></div><svg class="ties" viewBox="0 0 ${WIDTH} ${HEIGHT}" aria-hidden="true">${wires}</svg>${blocks}`;
};
