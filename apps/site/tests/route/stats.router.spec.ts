import { describe, expect, it } from "vitest";
import { StatsRouter } from "../../src/route/index.js";
import { fakeEnv } from "../support.js";

const rows = [{ email: "=1+1@b.test", what: "deb", updates: 1, added: "2026-12-24 10:00:00" }];
const ask = (path: string, password?: string, busy = false) =>
  StatsRouter.handle(
    new Request(`https://site.test${path}`, {
      headers: password ? { authorization: `Basic ${btoa(`me:${password}`)}` } : {},
    }),
    fakeEnv({ rows, busy }).env,
  );

describe("StatsRouter", () => {
  it("opens only with the password, and stops a guesser", async () => {
    expect((await ask("/stats")).status).toBe(401);
    expect((await ask("/stats", "wrong")).status).toBe(401);
    expect((await ask("/stats", "wrong", true)).status).toBe(429);
    expect((await ask("/stats", "open")).status).toBe(200);
  });

  it("stays shut when no password is set", async () => {
    const { env } = fakeEnv();
    const request = new Request("https://site.test/stats", {
      headers: { authorization: `Basic ${btoa("me:undefined")}` },
    });
    expect((await StatsRouter.handle(request, { ...env, STATS_PASSWORD: "" })).status).toBe(401);
  });

  it("gives a spreadsheet no cell it would run", async () => {
    const text = await (await ask("/stats/emails.csv", "open")).text();
    expect(text).toContain(`"'=1+1@b.test","deb","yes"`);
  });
});
