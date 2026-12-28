import type { Env } from "../env.js";
import { AppFile, EmailMark } from "../primitive/index.js";

const BOT = /bot|crawl|spider|slurp|preview|monitor|headless|facebookexternalhit/i;

const away = (to: string): Response =>
  new Response(null, { status: 302, headers: { location: to, "cache-control": "no-store" } });

// GET /download/<what>: the file, for a browser that has left an email. Any other is sent
// back to the page, which asks for one.
export class DownloadRouter {
  private constructor() {}

  public static async handle(
    request: Request,
    env: Env,
    context: Pick<ExecutionContext, "waitUntil">,
  ): Promise<Response> {
    if (request.method !== "GET" && request.method !== "HEAD")
      return new Response(null, { status: 405, headers: { allow: "GET, HEAD" } });
    const { origin, pathname } = new URL(request.url);
    const what = pathname.slice("/download/".length);
    const name = AppFile.nameOf(what, env.VERSION);
    const copy = AppFile.urlOf(what, env.VERSION);
    if (!name || !copy) return away(`${origin}/#download`);
    if (!EmailMark.isOn(request)) return away(`${origin}/?get=${what}#download`);

    // `range` lets a browser go on with a download that broke off.
    const ranged = request.headers.has("range");
    const file = await env.FILES.get(
      `${env.VERSION}/${name}`,
      ranged ? { range: request.headers } : {},
    ).catch(() => null);
    const part = ranged && file?.range && "offset" in file.range ? file.range : null;
    const from = part?.offset ?? 0;
    // The rest of a broken-off download is the same download.
    if (request.method === "GET" && from === 0)
      context.waitUntil(DownloadRouter.count(request, env, what));
    // GitHub has the same files, for when the bucket can't give one.
    if (!file) return away(copy);

    const length = part ? (part.length ?? file.size - from) : file.size;
    const headers = new Headers({
      "content-type": "application/octet-stream",
      "content-disposition": `attachment; filename="${name}"`,
      "content-length": String(length),
      "accept-ranges": "bytes",
      "cache-control": "private, no-store",
      etag: file.httpEtag,
    });
    if (part) headers.set("content-range", `bytes ${from}-${from + length - 1}/${file.size}`);
    if (request.method === "HEAD") return new Response(null, { headers });
    return new Response(file.body, { status: part ? 206 : 200, headers });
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
