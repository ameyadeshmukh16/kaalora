import js from "@eslint/js";
import reactHooks from "eslint-plugin-react-hooks";
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["**/dist/**", "**/coverage/**", "**/wasm/**", "**/native/**", "reference/**", "discovery/**"] },
  js.configs.recommended,
  ...tseslint.configs.strict,
  // The web app (R1.6): React hooks rules, including the React Compiler checks.
  { files: ["apps/web/src/**/*.{ts,tsx}"], ...reactHooks.configs.flat.recommended },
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
