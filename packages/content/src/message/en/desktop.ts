// The desktop app's own screens. The map and the insights inside it speak from `graph`.
export const desktop = {
  "desktop.title": "Open a project",
  "desktop.description":
    "Wiremap reads the folder on this computer and maps its imports and routes. Nothing is run, changed or sent.",
  "desktop.open": "Open folder",
  "desktop.open.key": "or press Ctrl+O",
  "desktop.recent": "Recent",
  "desktop.missing": "Not there any more: {path}",
  "desktop.forget": "Take {name} off the list",
  "desktop.back": "All folders",
  "desktop.view": "View",
  "desktop.map": "Map",
  "desktop.insights": "Insights",
  "desktop.again": "Read again",
  "desktop.reading": "Reading {name}…",
  "desktop.readingShort": "Reading…",
  "desktop.failed": "The folder could not be read.",
  "desktop.nothing": "No code found here",
  "desktop.nothing.description":
    "Wiremap reads TypeScript, JavaScript, PHP and Rust. Pick the folder that holds the project.",
} as const;
