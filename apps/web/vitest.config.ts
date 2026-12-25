import { defineConfig } from "vitest/config";

/** Pure view-model and formatting tests; they run the real engine in Node. */
export default defineConfig({
  test: { include: ["test/**/*.test.ts"], environment: "node", testTimeout: 60_000 },
});
