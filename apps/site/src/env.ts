// The Worker's bindings and secrets, as `wrangler.toml` and `wrangler secret put` give them.
export interface Env {
  readonly ASSETS: Fetcher;
  readonly DB: D1Database;
  readonly FILES: R2Bucket;
  readonly LIMIT: RateLimit;
  readonly VERSION: string;
  // Opens /stats. Unset, nobody can.
  readonly STATS_PASSWORD?: string;
}
