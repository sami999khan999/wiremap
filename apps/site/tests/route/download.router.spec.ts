import { describe, expect, it } from "vitest";
import { DownloadRouter } from "../../src/route/index.js";
import { fakeEnv } from "../support.js";

const ask = async (what: string, headers: Record<string, string> = {}) => {
  const { env, ran } = fakeEnv();
  const waiting: Promise<unknown>[] = [];
  const request = new Request(`https://site.test/download/${what}`, {
    headers: { "user-agent": "Firefox", ...headers },
  });
  const response = await DownloadRouter.handle(request, env, {
    waitUntil: (promise) => void waiting.push(promise),
  });
  await Promise.all(waiting);
  return { response, ran };
};
const left = { cookie: "a=b; wm_email=1" };

describe("DownloadRouter", () => {
  it("sends a browser with no email back to be asked", async () => {
    const { response, ran } = await ask("deb", { cookie: "wm_email=10" });
    expect(response.status).toBe(302);
    expect(response.headers.get("location")).toBe("https://site.test/?get=deb#download");
    expect(ran).toEqual([]);
  });

  it("hands the file over under its name, and counts it", async () => {
    const { response, ran } = await ask("deb", left);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-disposition")).toContain("Wiremap_1.2.3_amd64.deb");
    expect(response.headers.get("content-length")).toBe("10");
    expect(await response.text()).toBe("0123456789");
    expect(ran[0]?.values).toEqual(["deb", "1.2.3"]);
  });

  it("goes on with a broken-off download without counting it twice", async () => {
    const { response, ran } = await ask("deb", { ...left, range: "bytes=4-" });
    expect(response.status).toBe(206);
    expect(response.headers.get("content-range")).toBe("bytes 4-9/10");
    expect(await response.text()).toBe("456789");
    expect(ran).toEqual([]);
  });

  it("does not count a bot, and says when a file is missing", async () => {
    expect((await ask("deb", { ...left, "user-agent": "Googlebot" })).ran).toEqual([]);
    expect((await ask("tar", left)).response.status).toBe(503);
    expect((await ask("windows", left)).response.status).toBe(503);
    expect((await ask("macos", left)).response.headers.get("location")).toContain("/#download");
  });
});
