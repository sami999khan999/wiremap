import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// Puts the built desktop app in the bucket the downloads come from. Run the desktop app's
// `app:build` and `app:pack` first, then set VERSION in wrangler.toml and deploy.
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
  join(bundle, `tar/Wiremap-${version}-linux-x64.tar.gz`),
];
for (const file of files) if (!existsSync(file)) throw new Error(`${file} is not built`);
for (const file of files) {
  const key = `wiremap-downloads/${version}/${file.split("/").pop()}`;
  const put = spawnSync("wrangler", ["r2", "object", "put", key, "--file", file, "--remote"], {
    cwd: here,
    stdio: "inherit",
  });
  if (put.status !== 0) process.exit(put.status ?? 1);
}
