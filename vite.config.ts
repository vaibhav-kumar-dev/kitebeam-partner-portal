import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// base "./" so the build works from a GitHub Pages sub-folder
export default defineConfig({
  base: "./",
  plugins: [react()],
  build: { outDir: "docs", emptyOutDir: true },
});
