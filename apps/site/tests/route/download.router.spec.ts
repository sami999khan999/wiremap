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

  it("sends a file the bucket lacks on to its copy on GitHub, and counts it", async () => {
    const { response, ran } = await ask("windows", left);
    expect(response.status).toBe(302);
    expect(response.headers.get("location")).toBe(
      "https://github.com/sami999khan999/wiremap/releases/download/desktop-v1.2.3/Wiremap_1.2.3_x64-setup.exe",
    );
    expect(ran[0]?.values).toEqual(["windows", "1.2.3"]);
  });

  it("does not count a bot, and has no file for macOS", async () => {
    expect((await ask("deb", { ...left, "user-agent": "Googlebot" })).ran).toEqual([]);
    expect((await ask("macos", left)).response.headers.get("location")).toContain("/#download");
  });
});
