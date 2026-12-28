import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { chmod, copyFile, cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// Fills `src-tauri/helper/`, which goes into the app: the built CLI, its three npm dependencies and
// a Node.js to run them, so the app needs nothing installed on the computer.
const here = dirname(fileURLToPath(import.meta.url));
const cli = join(here, "../cli");
const out = join(here, "src-tauri/helper");
const cache = join(here, "node_modules/.cache/node");

// Node.js 24 (LTS). For a new version, take the sum from nodejs.org's SHASUMS256.txt.
const NODE = "v24.24.0";
const SUMS = {
  "win32-x64": "97cde0e6f2bfc44422cdb37ea507ca06f257b8bd70852ee532d44684e46561fc",
  "linux-x64": "e18f625c59096773a08eabc889e41a9b44a265478ca3ad36441b66f8216dde17",
};

// The system the app is for: this one, or the one named, as in `win32-x64`.
const platform = process.argv[2] ?? `${process.platform}-${process.arch}`;
const windows = platform === "win32-x64";
const sum = SUMS[platform];
if (!sum)
  throw new Error(
    `No Node.js is pinned for ${platform} yet: the app is built for linux-x64 and win32-x64.`,
  );

execFileSync("pnpm", ["--filter", "@loadbearing/cli", "build"], { cwd: here, stdio: "inherit" });

const name = `node-${NODE}-${windows ? "win-x64" : platform}`;
const file = `${name}.${windows ? "zip" : "tar.xz"}`;
const archive = join(cache, file);
await mkdir(cache, { recursive: true });
if (!existsSync(archive)) {
  const response = await fetch(`https://nodejs.org/dist/${NODE}/${file}`);
  if (!response.ok) throw new Error(`nodejs.org answered ${response.status} for ${name}`);
  await writeFile(archive, Buffer.from(await response.arrayBuffer()));
}
const found = createHash("sha256")
  .update(await readFile(archive))
  .digest("hex");
if (found !== sum) {
  await rm(archive);
  throw new Error(`${name} is not the file it should be. Run this again to fetch it anew.`);
}
const node = windows ? "node.exe" : "bin/node";
const wanted = [`${name}/${node}`, `${name}/LICENSE`];
if (windows) execFileSync("unzip", ["-qo", archive, ...wanted, "-d", cache]);
else execFileSync("tar", ["-xf", archive, "-C", cache, ...wanted]);

await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
const program = join(out, windows ? "node.exe" : "node");
await copyFile(join(cache, name, node), program);
await chmod(program, 0o755);
// Node.js ships with 18 MB of debug symbols, which nothing here reads.
if (!windows) execFileSync("strip", [program]);
await copyFile(join(cache, name, "LICENSE"), join(out, "node-LICENSE.txt"));
await writeFile(join(out, "package.json"), '{ "type": "module" }\n');
for (const each of ["index.js", "tree-sitter-php.wasm", "tree-sitter-rust.wasm"])
  await copyFile(join(cli, "dist", each), join(out, each));

// Only what runs: TypeScript alone is 20 MB of declarations and translations otherwise.
const PARTS = {
  typescript: ["package.json", "LICENSE.txt", "ThirdPartyNoticeText.txt", "lib/typescript.js"],
  "web-tree-sitter": ["package.json", "LICENSE", "tree-sitter.js", "tree-sitter.wasm"],
  yaml: ["package.json", "LICENSE", "dist"],
};
const require = createRequire(join(cli, "package.json"));
for (const [dependency, parts] of Object.entries(PARTS)) {
  let root = dirname(require.resolve(dependency));
  while (!existsSync(join(root, "LICENSE")) && !existsSync(join(root, "LICENSE.txt")))
    root = dirname(root);
  for (const part of parts) {
    const from = join(root, part);
    if (existsSync(from))
      await cp(from, join(out, "node_modules", dependency, part), { recursive: true });
  }
}
console.log(`wrote ${out}`);
