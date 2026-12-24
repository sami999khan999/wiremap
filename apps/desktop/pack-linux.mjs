import { spawnSync } from "node:child_process";
import { cp, mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// The built app as a tar.gz, for a distribution that takes no deb: the same files, and an
// `install.sh` that puts them under `~/.local`. Run it after `app:build`.
const here = dirname(fileURLToPath(import.meta.url));
const bundles = join(here, "src-tauri/target/release/bundle");
const { version } = JSON.parse(await readFile(join(here, "package.json"), "utf8"));
const built = (await readdir(join(bundles, "deb"), { withFileTypes: true })).find(
  (each) => each.isDirectory() && each.name.startsWith(`Wiremap_${version}_`),
);
if (!built) throw new Error("Nothing is built yet: run `app:build` first.");

const INSTALL = `#!/bin/sh
# Installs Wiremap for you alone, under ~/.local. No root. "./install.sh --remove" undoes it.
set -eu
here=$(cd "$(dirname "$0")" && pwd)
to="\${HOME}/.local"
rm -rf "$to/lib/Wiremap"
rm -f "$to/bin/wiremap-desktop" "$to/share/applications/Wiremap.desktop"
rm -f "$to"/share/icons/hicolor/*/apps/wiremap-desktop.png
if [ "\${1:-}" = "--remove" ]; then echo "Wiremap is removed."; exit 0; fi
mkdir -p "$to/bin" "$to/lib" "$to/share/applications" "$to/share/icons"
cp "$here/usr/bin/wiremap-desktop" "$to/bin/"
cp -r "$here/usr/lib/Wiremap" "$to/lib/"
cp -r "$here/usr/share/icons/hicolor" "$to/share/icons/"
sed "s|^Exec=[^ ]*|Exec=\\"$to/bin/wiremap-desktop\\"|" "$here/usr/share/applications/Wiremap.desktop" \\
  > "$to/share/applications/Wiremap.desktop"
if command -v update-desktop-database >/dev/null; then update-desktop-database "$to/share/applications"; fi
if ldd "$to/bin/wiremap-desktop" | grep -q "not found"; then
  echo "Wiremap is installed, but these libraries are missing. It needs WebKitGTK 4.1:"
  ldd "$to/bin/wiremap-desktop" | grep "not found"
  exit 1
fi
echo "Wiremap is installed. Open it from your applications."
`;

const name = `Wiremap-${version}-linux-x64`;
const out = join(bundles, "tar");
await rm(out, { recursive: true, force: true });
await mkdir(join(out, name), { recursive: true });
await cp(join(bundles, "deb", built.name, "data/usr"), join(out, name, "usr"), { recursive: true });
await writeFile(join(out, name, "install.sh"), INSTALL, { mode: 0o755 });
const packed = spawnSync(
  "tar",
  ["--owner=0", "--group=0", "--numeric-owner", "-czf", `${name}.tar.gz`, name],
  { cwd: out, stdio: "inherit" },
);
if (packed.status !== 0) throw new Error("tar failed");
console.log(join(out, `${name}.tar.gz`));
