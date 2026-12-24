import type { Env } from "../env.js";

const digest = (text: string): Promise<ArrayBuffer> =>
  crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));

export class Guard {
  private constructor() {}

  // Ten tries a minute for each visitor and purpose: plenty for a person, few for a script.
  public static async allows(request: Request, env: Env, purpose: string): Promise<boolean> {
    const from = request.headers.get("cf-connecting-ip") ?? "";
    return (await env.LIMIT.limit({ key: `${purpose}:${from}` })).success;
  }

  // Compared as digests, every byte of them, so the time it takes says nothing.
  public static async isOwner(request: Request, env: Env): Promise<boolean> {
    const [scheme, value] = (request.headers.get("authorization") ?? "").split(" ");
    if (!env.STATS_PASSWORD || scheme !== "Basic" || !value) return false;
    let given: string;
    try {
      given = atob(value).split(":").slice(1).join(":");
    } catch {
      return false;
    }
    const [left, right] = await Promise.all([digest(given), digest(env.STATS_PASSWORD)]);
    const other = new Uint8Array(right);
    return new Uint8Array(left).reduce((sum, byte, at) => sum | (byte ^ (other[at] ?? 0)), 0) === 0;
  }
}
