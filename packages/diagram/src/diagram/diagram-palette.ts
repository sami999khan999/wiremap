import type { DiagramTone } from "./diagram-model.js";
import type { DiagramColors } from "./diagram-painter.js";

const TONES: Readonly<Record<DiagramTone, string>> = Object.freeze({
  primary: "var(--primary)",
  cool: "color-mix(in oklch, var(--success) 50%, var(--primary))",
  warm: "color-mix(in oklch, var(--danger) 60%, var(--primary))",
  success: "var(--success)",
  warning: "var(--warning)",
  neutral: "var(--fg-muted)",
});

// The twelve colours, and mixes of them, as the values a canvas can take. The browser
// resolves each through a hidden element, so a theme needs nothing written for the diagram.
export class DiagramPalette {
  private constructor() {}

  public static read(canvas: HTMLCanvasElement): DiagramColors {
    const probe = document.createElement("span");
    probe.hidden = true;
    canvas.after(probe);
    const style = getComputedStyle(probe);
    const read = (color: string) => {
      probe.style.color = color;
      return style.color;
    };
    const tint = (name: string, share: number, base: string) =>
      read(`color-mix(in oklch, var(${name}) ${share}%, ${base})`);
    const tones = Object.fromEntries(
      Object.entries(TONES).map(([tone, color]) => [tone, read(color)]),
    ) as Record<DiagramTone, string>;
    // Through the element, because the token is in rem and a canvas takes pixels.
    probe.style.borderRadius = "var(--radius-lg)";
    const colors: DiagramColors = {
      page: read("var(--bg)"),
      surface: read("var(--surface)"),
      muted: read("var(--muted)"),
      border: read("var(--border)"),
      fg: read("var(--fg)"),
      fgMuted: read("var(--fg-muted)"),
      primary: read("var(--primary)"),
      warning: read("var(--warning)"),
      linked: tint("--primary", 55, "var(--border)"),
      soft: tint("--primary", 13, "transparent"),
      chip: tint("--primary", 18, "transparent"),
      caution: tint("--warning", 28, "transparent"),
      tones,
      sans: style.getPropertyValue("--font-sans").trim() || "sans-serif",
      mono: style.getPropertyValue("--font-mono").trim() || "monospace",
      radius: Number.parseFloat(style.borderTopLeftRadius) || 0,
    };
    probe.remove();
    return colors;
  }
}
