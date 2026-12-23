import inter from "@fontsource-variable/inter/files/inter-latin-wght-normal.woff2?url";
import mono from "@fontsource-variable/jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2?url";
import { DiagramWorker, type DiagramWorkerScope } from "@loadbearing/diagram";

// Imported directly, not through `~/import.js`: that surface is the whole page's code, and a
// worker that pulls it in loads all of it a second time.
const scope = self as unknown as DiagramWorkerScope & { readonly fonts: FontFaceSet };

// The files the page's stylesheet already asked for, so these come from the cache. A slow one
// is not waited for past a second.
const load = async (family: string, url: string): Promise<void> => {
  const font = new FontFace(family, `url(${url})`, { weight: "100 900" });
  scope.fonts.add(await font.load());
};

DiagramWorker.serve(
  scope,
  Promise.race([
    Promise.all([load("Inter Variable", inter), load("JetBrains Mono Variable", mono)]),
    new Promise((resolve) => setTimeout(resolve, 1_000)),
  ]),
);
