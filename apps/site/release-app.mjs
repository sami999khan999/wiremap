import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// Puts the built desktop app in the R2 bucket downloads come from, and the same files in a GitHub
// release. Run its `app:build` and `app:pack` first, then set VERSION in wrangler.toml and deploy.
const here = dirname(fileURLToPath(import.meta.url));
const desktop = join(here, "../desktop");
const { version } = JSON.parse(readFileSync(join(desktop, "package.json"), "utf8"));
const bundle = join(desktop, "src-tauri/target/release/bundle");
const files = [
  join(bundle, `deb/Wiremap_${version}_amd64.deb`),
  join(
    desktop,
    `src-tauri/target/x86_64-pc-windows-msvc/release/bundle/nsis/Wiremap_${version}_x64-setup.exe`,
  ),
  join(bundle, `tar/Wiremap-${version}-linux-x64.tar.xz`),
];
for (const file of files) if (!existsSync(file)) throw new Error(`${file} is not built`);
const run = (command, args) => {
  const done = spawnSync(command, args, { cwd: here, stdio: "inherit" });
  if (done.status !== 0) process.exit(done.status ?? 1);
};
for (const file of files) {
  const key = `wiremap-downloads/${version}/${file.split("/").pop()}`;
  run("wrangler", ["r2", "object", "put", key, "--file", file, "--remote"]);
}
// A second run for the same version replaces the files, so the two places never differ.
const tag = `desktop-v${version}`;
const repo = ["--repo", "sami999khan999/wiremap"];
if (spawnSync("gh", ["release", "view", tag, ...repo]).status === 0)
  run("gh", ["release", "upload", tag, ...files, "--clobber", ...repo]);
else
  run("gh", [
    ...["release", "create", tag, ...files, ...repo],
    ...["--title", `Wiremap ${version}`, "--generate-notes"],
  ]);
