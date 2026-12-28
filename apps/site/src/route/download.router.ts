import type { Env } from "../env.js";
import { AppFile, EmailMark } from "../primitive/index.js";

const BOT = /bot|crawl|spider|slurp|preview|monitor|headless|facebookexternalhit/i;

const away = (to: string): Response =>
  new Response(null, { status: 302, headers: { location: to, "cache-control": "no-store" } });

// GET /download/<what>: on to the file on GitHub, for a browser that has left an email. Any
// other is sent back to the page, which asks for one.
export class DownloadRouter {
  private constructor() {}

  public static handle(
    request: Request,
    env: Env,
    context: Pick<ExecutionContext, "waitUntil">,
  ): Response {
    if (request.method !== "GET" && request.method !== "HEAD")
      return new Response(null, { status: 405, headers: { allow: "GET, HEAD" } });
    const { origin, pathname } = new URL(request.url);
    const what = pathname.slice("/download/".length);
    const file = AppFile.urlOf(what, env.VERSION);
    if (!file) return away(`${origin}/#download`);
    if (!EmailMark.isOn(request)) return away(`${origin}/?get=${what}#download`);

    if (request.method === "GET") context.waitUntil(DownloadRouter.count(request, env, what));
    return away(file);
  }

  private static async count(request: Request, env: Env, what: string): Promise<void> {
    const agent = request.headers.get("user-agent") ?? "";
    if (!agent || BOT.test(agent)) return;
    await env.DB.prepare(
      `INSERT INTO downloads (day, what, version, count) VALUES (date('now'), ?, ?, 1)
       ON CONFLICT DO UPDATE SET count = count + 1`,
    )
      .bind(what, env.VERSION)
      .run();
  }
}
