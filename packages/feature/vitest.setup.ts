import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// Required with `globals: false` — `@testing-library/react` registers this itself only
// under globals, and without it a second `render` in a file leaves the first mounted.
afterEach(cleanup);

// jsdom lays nothing out, so there is no size to observe; the parts that watch one still
// have to mount.
globalThis.ResizeObserver ??= class {
  public observe() {}
  public unobserve() {}
  public disconnect() {}
};
