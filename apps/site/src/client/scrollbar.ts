import { buildCSS, createGlassScroll, type GlassScrollInstance } from "glass-scroll/core";

// The page's own bar, as `PageScrollbar` in packages/ui draws it, for a page with no React.
let bar: GlassScrollInstance | null = null;
const style = document.createElement("style");
style.textContent = buildCSS({
  scope: "all",
  colorScheme: "light",
  theme: {
    thumbBg: "color-mix(in oklch, var(--fg-muted) 45%, transparent)",
    thumbBgHover: "color-mix(in oklch, var(--fg-muted) 70%, transparent)",
    thumbBgActive: "color-mix(in oklch, var(--fg) 70%, transparent)",
    thumbShadow: "inset 0 0 0 1px color-mix(in oklch, var(--bg) 30%, transparent)",
    trackBg: "transparent",
  },
});

// Off while the live map is open: it brings the React one, and a page has one bar.
export function setPageBar(on: boolean): void {
  if (on && !bar) {
    document.head.append(style);
    bar = createGlassScroll(window, { axis: "y" });
  } else if (!on && bar) {
    bar.destroy();
    bar = null;
    style.remove();
  }
}
