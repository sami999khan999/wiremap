// What a person can ask for: a file, or to be told when there is one for their system.
const FILES: Readonly<Record<string, { label: string; name: (version: string) => string }>> = {
  deb: { label: "Debian and Ubuntu (.deb)", name: (version) => `Wiremap_${version}_amd64.deb` },
  windows: { label: "Windows (.exe)", name: (version) => `Wiremap_${version}_x64-setup.exe` },
  tar: { label: "Any Linux (.tar.xz)", name: (version) => `Wiremap-${version}-linux-x64.tar.xz` },
};
const WAITING: Readonly<Record<string, string>> = {
  macos: "Waiting for macOS",
};

// `desktop-v`, not `v`: a `v*` tag publishes the Docker image.
const RELEASES = "https://github.com/sami999khan999/wiremap/releases/download/desktop-v";

export class AppFile {
  private constructor() {}

  public static nameOf(what: string, version: string): string | null {
    return Object.hasOwn(FILES, what) ? (FILES[what]?.name(version) ?? null) : null;
  }

  public static urlOf(what: string, version: string): string | null {
    const name = AppFile.nameOf(what, version);
    return name ? `${RELEASES}${version}/${name}` : null;
  }

  public static labelOf(what: string): string | null {
    if (Object.hasOwn(FILES, what)) return FILES[what]?.label ?? null;
    return Object.hasOwn(WAITING, what) ? (WAITING[what] ?? null) : null;
  }
}
