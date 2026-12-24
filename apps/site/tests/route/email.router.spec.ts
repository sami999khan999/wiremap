import { describe, expect, it } from "vitest";
import { EmailRouter } from "../../src/route/index.js";
import { fakeEnv } from "../support.js";

const post = (body: unknown, origin = "https://site.test"): Request =>
  new Request("https://site.test/api/email", {
    method: "POST",
    headers: { origin },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });

describe("EmailRouter", () => {
  it("keeps the address, and marks the browser without putting it in the cookie", async () => {
    const { env, ran } = fakeEnv();
    const response = await EmailRouter.handle(post({ email: " Ann@Shop.Test ", what: "deb" }), env);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ url: "/download/deb" });
    expect(ran[0]?.values).toEqual(["ann@shop.test", "deb", 0]);
    expect(response.headers.get("set-cookie")).toMatch(/^wm_email=1; .*HttpOnly/);
  });

  it("asks for updates only when ticked, or when there is no file yet", async () => {
    const { env, ran } = fakeEnv();
    await EmailRouter.handle(post({ email: "a@b.test", what: "tar", updates: true }), env);
    const waiting = await EmailRouter.handle(post({ email: "a@b.test", what: "macos" }), env);

    expect(ran.map((each) => each.values[2])).toEqual([1, 1]);
    expect(await waiting.json()).toEqual({ url: null });
  });

  it.each([
    ["an address that is none", { email: "nope", what: "deb" }, 422],
    ["a file there is none of", { email: "a@b.test", what: "constructor" }, 422],
    ["a body that is not JSON", "{", 400],
    ["a body of null", "null", 422],
    ["a body too long", { email: "a".repeat(2_000) }, 413],
  ])("refuses %s, and keeps nothing", async (_, body, status) => {
    const { env, ran } = fakeEnv();
    expect((await EmailRouter.handle(post(body), env)).status).toBe(status);
    expect(ran).toEqual([]);
  });

  it("refuses another site, a flood, and quietly drops a bot", async () => {
    const { env, ran } = fakeEnv();
    const body = { email: "a@b.test", what: "deb" };
    expect((await EmailRouter.handle(post(body, "https://other.test"), env)).status).toBe(403);
    expect((await EmailRouter.handle(post(body), fakeEnv({ busy: true }).env)).status).toBe(429);
    const bot = await EmailRouter.handle(post({ ...body, company: "x" }), env);
    expect(bot.status).toBe(200);
    expect(bot.headers.get("set-cookie")).toBeNull();
    expect(ran).toEqual([]);
  });
});
