import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import viteReact from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { boardHtml } from "./src/client/board-plan.js";

const at = (path: string): string => fileURLToPath(new URL(path, import.meta.url));

// The version the page names is the one the Worker hands out, so it is read from there.
const version = /^VERSION = "([^"]+)"/m.exec(readFileSync(at("wrangler.toml"), "utf8"))?.[1];
if (!version) throw new Error("wrangler.toml names no VERSION");

const parts: Readonly<Record<string, string>> = { version, board: boardHtml() };
const fill = (html: string): string =>
  html.replace(/\[\[(\w+)\]\]/g, (_, name: string) => {
    const part = parts[name];
    if (part === undefined) throw new Error(`The page names an unknown part: ${name}`);
    return part;
  });

export default defineConfig({
  plugins: [
    tailwindcss(),
    viteReact(),
    {
      name: "app-version",
      transformIndexHtml: {
        order: "pre",
        handler: fill,
      },
    },
  ],
  define: { __VERSION__: JSON.stringify(version) },
  worker: { format: "es" },
  build: {
    target: "es2022",
    chunkSizeWarningLimit: 2_000,
    rollupOptions: { input: [at("index.html"), at("privacy.html"), at("404.html")] },
  },
});
