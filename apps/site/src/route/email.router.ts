import type { Env } from "../env.js";
import { AppFile, EmailMark, Guard } from "../primitive/index.js";

const EMAIL = /^[^\s@,;:<>"]{1,64}@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/;

const textOf = (value: unknown): string => (typeof value === "string" ? value : "");

const answer = (status: number, body: object, headers: Record<string, string> = {}): Response =>
  Response.json(body, { status, headers: { "cache-control": "no-store", ...headers } });

// POST /api/email: the address a download asks for first.
export class EmailRouter {
  private constructor() {}

  public static async handle(request: Request, env: Env): Promise<Response> {
    if (request.method !== "POST") return answer(405, { error: "method" }, { allow: "POST" });
    // Only from the site's own page.
    if (request.headers.get("origin") !== new URL(request.url).origin)
      return answer(403, { error: "origin" });
    if (!(await Guard.allows(request, env, "email"))) return answer(429, { error: "busy" });

    const text = await request.text();
    if (text.length > 1_000) return answer(413, { error: "size" });
    let body: Record<string, unknown>;
    try {
      body = Object(JSON.parse(text)) as Record<string, unknown>;
    } catch {
      return answer(400, { error: "body" });
    }
    const email = textOf(body.email).trim().toLowerCase();
    const what = textOf(body.what);
    const name = AppFile.nameOf(what, env.VERSION);
    const done = { url: name ? `/download/${what}` : null };
    // A field no person sees. What fills it in is told it worked, and nothing is kept.
    if (body.company) return answer(200, done);
    if (email.length > 254 || !EMAIL.test(email)) return answer(422, { error: "email" });
    if (!AppFile.labelOf(what)) return answer(422, { error: "what" });

    // Asking for updates once is not undone by a later download without the tick.
    await env.DB.prepare(
      `INSERT INTO emails (email, what, updates, added) VALUES (?1, ?2, ?3, datetime('now'))
       ON CONFLICT (email) DO UPDATE SET updates = MAX(updates, ?3)`,
    )
      .bind(email, what, body.updates === true || !name ? 1 : 0)
      .run();
    return answer(200, done, { "set-cookie": EmailMark.SET });
  }
}
