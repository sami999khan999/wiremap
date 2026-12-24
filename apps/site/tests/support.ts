import type { Env } from "../src/env.js";

export interface Ran {
  readonly sql: string;
  readonly values: readonly unknown[];
}

// The Worker's bindings, faked: what was run against the database is kept to be read back.
export function fakeEnv(
  options: {
    readonly busy?: boolean;
    readonly rows?: readonly object[];
    readonly file?: string;
  } = {},
): { readonly env: Env; readonly ran: Ran[] } {
  const ran: Ran[] = [];
  const statement = (sql: string, values: readonly unknown[] = []): object => ({
    bind: (...next: unknown[]) => statement(sql, next),
    run: async () => {
      ran.push({ sql, values });
    },
    all: async () => ({ results: sql.includes("FROM emails") ? (options.rows ?? []) : [] }),
  });
  const file = options.file ?? "0123456789";
  const env = {
    VERSION: "1.2.3",
    STATS_PASSWORD: "open",
    LIMIT: { limit: async () => ({ success: !options.busy }) },
    DB: { prepare: (sql: string) => statement(sql) },
    FILES: {
      get: async (key: string, { range }: { range?: Headers }) => {
        if (key !== "1.2.3/Wiremap_1.2.3_amd64.deb") return null;
        const from = Number(/bytes=(\d+)-/.exec(range?.get("range") ?? "")?.[1] ?? 0);
        return {
          size: file.length,
          httpEtag: '"e"',
          body: file.slice(from),
          ...(range ? { range: { offset: from, length: file.length - from } } : {}),
        };
      },
    },
  };
  return { env: env as unknown as Env, ran };
}
