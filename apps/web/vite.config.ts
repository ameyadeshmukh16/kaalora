import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

/** Largest file the service worker precaches; the biggest today is semo_18.se1 (1.3 MB). */
const MAX_PRECACHE_BYTES = 4 * 1024 * 1024;

export default defineConfig({
  // Relative base so the build works from any static host path and from file-like previews.
  base: "./",
  build: { target: "es2022" },
  plugins: [
    // R0.7: offline. The service worker precaches the app shell, the WASM module and the .se1
    // ephemeris files, so a reload without network still computes (brief: offline by default).
    VitePWA({
      registerType: "autoUpdate",
      injectRegister: "script",
      manifest: {
        name: "KAALORA",
        short_name: "KAALORA",
        description: "Offline Vedic Panchang and astrology (engine debug build)",
        start_url: "./",
        scope: "./",
        display: "standalone",
        background_color: "#fbf8f1",
        theme_color: "#fbf8f1",
        icons: [],
      },
      workbox: {
        globPatterns: ["**/*.{html,js,css,wasm,se1,webmanifest}"],
        maximumFileSizeToCacheInBytes: MAX_PRECACHE_BYTES,
        cleanupOutdatedCaches: true,
        navigateFallback: "index.html",
      },
    }),
  ],
});
