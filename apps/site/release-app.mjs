import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// Publishes the built desktop app as a GitHub release, where downloads come from. Run its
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
  join(bundle, `tar/Wiremap-${version}-linux-x64.tar.xz`),
];
for (const file of files) if (!existsSync(file)) throw new Error(`${file} is not built`);
const release = spawnSync(
  "gh",
  [
    ...["release", "create", `desktop-v${version}`, ...files],
    ...["--repo", "sami999khan999/wiremap", "--title", `Wiremap ${version}`, "--generate-notes"],
  ],
  { cwd: here, stdio: "inherit" },
);
process.exit(release.status ?? 1);
