import { spawnSync } from "node:child_process";
import { cp, mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// Installs the built app for this user alone, under `~/.local`: no root, and it works on a
// distribution that takes neither a deb nor an rpm. `--remove` takes it out again.
const here = dirname(fileURLToPath(import.meta.url));
const local = join(homedir(), ".local");
const bin = join(local, "bin/wiremap-desktop");
const lib = join(local, "lib/Wiremap");
const entry = join(local, "share/applications/Wiremap.desktop");
const icons = join(local, "share/icons/hicolor");
const SIZES = ["32x32", "128x128", "256x256@2", "512x512"];

await rm(bin, { force: true });
await rm(lib, { recursive: true, force: true });
await rm(entry, { force: true });
for (const size of SIZES) await rm(join(icons, size, "apps/wiremap-desktop.png"), { force: true });

if (!process.argv.includes("--remove")) {
  const bundles = join(here, "src-tauri/target/release/bundle/deb");
  const { version } = JSON.parse(await readFile(join(here, "package.json"), "utf8"));
  const built = (await readdir(bundles, { withFileTypes: true })).find(
    (each) => each.isDirectory() && each.name.startsWith(`Wiremap_${version}_`),
  );
  if (!built) throw new Error("Nothing is built yet: run `app:build` first.");
  const usr = join(bundles, built.name, "data/usr");
  for (const target of [bin, entry]) await mkdir(dirname(target), { recursive: true });
  await cp(join(usr, "bin/wiremap-desktop"), bin);
  await cp(join(usr, "lib/Wiremap"), lib, { recursive: true });
  await cp(join(usr, "share/icons/hicolor"), icons, { recursive: true });
  // A desktop session need not have `~/.local/bin` on its PATH.
  const text = await readFile(join(usr, "share/applications/Wiremap.desktop"), "utf8");
  await writeFile(entry, text.replace(/^Exec=\S+/m, `Exec="${bin}"`));
  console.log(`installed ${bin}`);
}
spawnSync("update-desktop-database", [dirname(entry)]);
