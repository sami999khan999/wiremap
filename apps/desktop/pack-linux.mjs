import { spawnSync } from "node:child_process";
import { cp, mkdir, readdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// The built app as a tar.xz, for a distribution that takes no deb, with an `install.sh`. Then the
// deb again with xz: Tauri only writes gzip, which is a third larger. Run it after `app:build`.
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
// The x86 filter and the larger window take a megabyte off what `-9` gives. Any xz unpacks it.
const XZ = "xz --x86 --lzma2=preset=9e,dict=64MiB";
const run = (command, args, options) => {
  const done = spawnSync(command, args, { stdio: "inherit", ...options });
  if (done.status !== 0) throw new Error(`${command} failed`);
};
run("tar", ["--owner=0", "--group=0", "--numeric-owner", "-I", XZ, "-cf", `${name}.tar.xz`, name], {
  cwd: out,
});
console.log(join(out, `${name}.tar.xz`));

// dpkg reads the three members in this order, so the archive is written whole, not updated.
const parts = join(bundles, "deb", built.name);
const deb = `${parts}.deb`;
run("sh", ["-c", `gzip -dc data.tar.gz | ${XZ} > data.tar.xz`], { cwd: parts });
await rm(`${deb}.new`, { force: true });
run("ar", ["rcD", `${deb}.new`, "debian-binary", "control.tar.gz", "data.tar.xz"], { cwd: parts });
await rm(join(parts, "data.tar.xz"));
await rename(`${deb}.new`, deb);
console.log(deb);

// Only the latest build is kept.
for (const each of await readdir(join(bundles, "deb")))
  if (/^Wiremap_.*_amd64(\.deb)?$/.test(each) && !each.startsWith(built.name))
    await rm(join(bundles, "deb", each), { recursive: true });
