import type { Env } from "./env.js";
import { DownloadRouter, EmailRouter, StatsRouter } from "./route/index.js";

// The page is static. What is dynamic is one line each, into a class a spec can reach.
export default {
  fetch: (request, env, context) => {
    const { pathname } = new URL(request.url);
    if (pathname === "/api/email") return EmailRouter.handle(request, env);
    if (pathname.startsWith("/download/")) return DownloadRouter.handle(request, env, context);
    if (pathname === "/stats" || pathname.startsWith("/stats/"))
      return StatsRouter.handle(request, env);
    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
