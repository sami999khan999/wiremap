import { defineConfig } from "vitest/config";

// Plain Node: every route here is fetch and three bindings, and the specs fake those.
export default defineConfig({
  test: { include: ["tests/**/*.spec.ts"] },
});
