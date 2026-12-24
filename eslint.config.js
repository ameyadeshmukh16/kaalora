import js from "@eslint/js";
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["**/dist/**", "**/coverage/**", "**/wasm/**", "**/native/**", "reference/**", "discovery/**"] },
  js.configs.recommended,
  ...tseslint.configs.strict,
  {
    // Build scripts run in Node (tzdb build, R0.8).
    files: ["packages/engine/tzdb/**/*.mjs"],
    languageOptions: {
      globals: {
        process: "readonly",
        console: "readonly",
        fetch: "readonly",
        Buffer: "readonly",
        URL: "readonly",
      },
    },
  },
);
