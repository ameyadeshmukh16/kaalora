import { defineConfig } from "vite";

export default defineConfig({
  // Relative base so the build works from any static host path and from file-like previews.
  base: "./",
  build: { target: "es2022" },
});
