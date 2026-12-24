import type { GraphDocument } from "../import.js";

type Route = GraphDocument["routes"][number];

export interface RouteGroup {
  // The path every route in it starts with, `/` for the ones that share nothing.
  readonly prefix: string;
  readonly routes: readonly Route[];
}

// Up to this many are read at once; more are taken apart by the next part of their path.
const TOGETHER = 12;
// Fewer than this are not worth a heading, and stay with the path above them.
const WORTH = 3;

const segments = (route: Route): readonly string[] => route.path.split("/").filter(Boolean);

// A long list of routes as the few places it is made of, in the order of their
// paths. The ones that share nothing come last.
export class RouteGroups {
  private constructor() {}

  public static of(routes: readonly Route[]): readonly RouteGroup[] {
    const rest = (group: RouteGroup) => (group.prefix === "/" ? 1 : 0);
    return RouteGroups.split(routes, []).sort(
      (a, b) => rest(a) - rest(b) || a.prefix.localeCompare(b.prefix),
    );
  }

  // What a row says under its group's heading; the route at the prefix itself says it whole.
  public static within(route: Route, prefix: string): string {
    if (prefix === "/" || !route.path.startsWith(`${prefix}/`)) return route.path;
    return route.path.slice(prefix.length);
  }

  private static split(routes: readonly Route[], prefix: readonly string[]): RouteGroup[] {
    const whole = [{ prefix: `/${prefix.join("/")}`, routes }];
    if (routes.length <= TOGETHER) return whole;

    const parts = new Map<string, Route[]>();
    for (const route of routes) {
      const next = segments(route)[prefix.length] ?? "";
      parts.set(next, [...(parts.get(next) ?? []), route]);
    }
    const own: Route[] = [];
    const deeper: RouteGroup[] = [];
    for (const [part, some] of parts) {
      if (part === "" || some.length < WORTH) own.push(...some);
      else deeper.push(...RouteGroups.split(some, [...prefix, part]));
    }
    if (deeper.length === 0) return whole;
    return own.length === 0 ? deeper : [{ prefix: `/${prefix.join("/")}`, routes: own }, ...deeper];
  }
}
