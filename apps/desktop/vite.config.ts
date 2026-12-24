import tailwindcss from "@tailwindcss/vite";
import viteReact from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// The page inside the window. Tauri serves `dist/` itself, so there is no server half.
export default defineConfig({
  plugins: [tailwindcss(), viteReact()],
  // Fixed, because `tauri.conf.json` names it.
  server: {
    port: 43140,
    strictPort: true,
    watch: { ignored: ["**/src-tauri/**"] },
  },
  clearScreen: false,
  worker: { format: "es" },
  build: { target: "es2023", chunkSizeWarningLimit: 2_000 },
});
