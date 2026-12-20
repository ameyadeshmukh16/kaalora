import { defineConfig } from "vitest/config";

/** Accuracy reports: run on demand (`pnpm --filter @kaalora/engine report`), not in `pnpm test`. */
export default defineConfig({
  test: {
    include: ["report/**/*.report.ts"],
    testTimeout: 600_000,
  },
});
