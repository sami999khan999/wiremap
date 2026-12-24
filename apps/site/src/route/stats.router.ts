import type { Env } from "../env.js";
import { AppFile, Guard } from "../primitive/index.js";

interface Left {
  readonly email: string;
  readonly what: string;
  readonly updates: number;
  readonly added: string;
}
interface Count {
  readonly what: string;
  readonly week: number;
  readonly month: number;
  readonly total: number;
}

const PRIVATE = { "cache-control": "no-store", "x-robots-tag": "noindex" };
const html = (text: string): string =>
  text.replace(/[&<>"']/g, (each) => `&#${each.charCodeAt(0)};`);
// Quoted, and never read by a spreadsheet as a formula.
const cell = (value: string): string =>
  `"${(/^[=+\-@]/.test(value) ? `'${value}` : value).replaceAll('"', '""')}"`;

// GET /stats, for the owner: download counts and the emails. Any user name, one password.
export class StatsRouter {
  private constructor() {}

  public static async handle(request: Request, env: Env): Promise<Response> {
    if (!(await Guard.isOwner(request, env))) {
      // Only a wrong guess uses up the allowance.
      const guessed = request.headers.has("authorization");
      if (guessed && !(await Guard.allows(request, env, "stats")))
        return new Response("Too many tries. Wait a minute.", { status: 429, headers: PRIVATE });
      return new Response("Password needed.", {
        status: 401,
        headers: { ...PRIVATE, "www-authenticate": 'Basic realm="Wiremap", charset="UTF-8"' },
      });
    }
    const { results: emails } = await env.DB.prepare(
      "SELECT email, what, updates, added FROM emails ORDER BY added DESC",
    ).all<Left>();
    if (new URL(request.url).pathname === "/stats/emails.csv") return StatsRouter.csv(emails);

    const since = (days: number): string =>
      `SUM(CASE WHEN day > date('now', '-${days} days') THEN count ELSE 0 END)`;
    const { results: counts } = await env.DB.prepare(
      `SELECT what, ${since(7)} AS week, ${since(30)} AS month, SUM(count) AS total
       FROM downloads GROUP BY what ORDER BY total DESC`,
    ).all<Count>();
    return new Response(StatsRouter.page(counts, emails), {
      headers: { ...PRIVATE, "content-type": "text/html; charset=utf-8" },
    });
  }

  private static csv(emails: readonly Left[]): Response {
    const rows = emails.map((each) =>
      [each.email, each.what, each.updates ? "yes" : "no", each.added].map(cell).join(","),
    );
    return new Response(`${["email,asked for,updates,added", ...rows].join("\r\n")}\r\n`, {
      headers: {
        ...PRIVATE,
        "content-type": "text/csv; charset=utf-8",
        "content-disposition": 'attachment; filename="wiremap-emails.csv"',
      },
    });
  }

  private static page(counts: readonly Count[], emails: readonly Left[]): string {
    const label = (what: string): string => html(AppFile.labelOf(what) ?? what);
    const downloads = counts.map(
      (each) =>
        `<tr><td>${label(each.what)}<td>${each.week}<td>${each.month}<td>${each.total}</tr>`,
    );
    const people = emails
      .slice(0, 500)
      .map(
        (each) =>
          `<tr><td>${html(each.email)}<td>${label(each.what)}<td>${each.updates ? "Yes" : "No"}<td>${html(each.added.slice(0, 10))}</tr>`,
      );
    return `<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>Wiremap downloads</title>
<style>
  :root { color-scheme: light dark; font: 15px/1.5 system-ui, sans-serif; }
  body { max-width: 860px; margin: 0 auto; padding: 48px 16px; }
  table { width: 100%; margin: 12px 0 48px; border-collapse: collapse; font-variant-numeric: tabular-nums; }
  th, td { padding: 10px 8px; border-bottom: 1px solid; text-align: left; overflow-wrap: anywhere; }
</style>
<h1>Downloads</h1>
<table><tr><th>File<th>7 days<th>30 days<th>All time</tr>${downloads.join("") || "<tr><td colspan=4>None yet.</tr>"}</table>
<h1>Emails (${emails.length})</h1>
<p><a href="/stats/emails.csv">Save as a spreadsheet (.csv)</a>. Write only to those with a Yes under Updates.</p>
<table><tr><th>Email<th>Asked for<th>Updates<th>Added</tr>${people.join("") || "<tr><td colspan=4>None yet.</tr>"}</table></html>`;
  }
}
