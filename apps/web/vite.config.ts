import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

/** Largest file the service worker precaches; the biggest today is semo_18.se1 (1.3 MB). */
const MAX_PRECACHE_BYTES = 4 * 1024 * 1024;

const page = (name: string): string => fileURLToPath(new URL(name, import.meta.url));

export default defineConfig({
  // Relative base so the build works from any static host path and from file-like previews.
  base: "./",
  build: {
    target: "es2022",
    rollupOptions: {
      // index.html: the app (R1.6). debug.html: the R0 engine debug page, kept for the
      // cross-browser output-hash check (OD-2, Safari).
      input: { main: page("index.html"), debug: page("debug.html") },
    },
  },
  plugins: [
    react(),
    tailwindcss(),
    // R0.7: offline. The service worker precaches the app shell, fonts, the WASM module and the
    // .se1 ephemeris files, so a reload without network still computes (brief: offline by default).
    VitePWA({
      registerType: "autoUpdate",
      injectRegister: "script",
      manifest: {
        name: "KAALORA",
        short_name: "KAALORA",
        description: "Offline Vedic Panchang and moment viewer",
        start_url: "./",
        scope: "./",
        display: "standalone",
        background_color: "#FBF5E6",
        theme_color: "#A3161A",
        icons: [],
      },
      workbox: {
        globPatterns: ["**/*.{html,js,css,wasm,se1,webmanifest,woff2}"],
        maximumFileSizeToCacheInBytes: MAX_PRECACHE_BYTES,
        cleanupOutdatedCaches: true,
        navigateFallback: "index.html",
      },
    }),
  ],
});
