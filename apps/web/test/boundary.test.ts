/**
 * The UI only renders engine output (CLAUDE.md non-negotiable; AI Studio review items 1-3):
 * no imports of the engine's calculation modules, no fixed IST offset, no AI Studio template
 * dependencies, and no network calls other than fetching the app's own WASM and ephemeris files.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const srcDir = fileURLToPath(new URL("../src/", import.meta.url));
const appRoot = fileURLToPath(new URL("../", import.meta.url));

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? files(p) : [p];
  });
}

// The R0 debug page (src/debug) exercises the engine internals on purpose; the app does not.
const appFiles = files(srcDir).filter(
  (f) => !f.includes(`${join(srcDir, "debug")}`) && /\.(ts|tsx)$/.test(f),
);

describe("UI boundary", () => {
  it("imports only the engine API, contract types and time formatting", () => {
    const allowed = new Set([
      "@kaalora/engine/engine",
      "@kaalora/engine/types",
      "@kaalora/engine/time/local",
      "@kaalora/engine/time/julian",
      "@kaalora/engine/time/civil",
      "@kaalora/engine/time/bundledTzdb",
      "@kaalora/engine/wasm/swisseph.wasm?url",
      "@kaalora/engine/ephe/sepl_18.se1?url",
      "@kaalora/engine/ephe/semo_18.se1?url",
    ]);
    const used = appFiles.flatMap((f) =>
      [...readFileSync(f, "utf-8").matchAll(/from ['"](@kaalora\/engine[^'"]*)['"]/g)].map((m) => m[1]),
    );
    expect(used.filter((u) => u !== undefined && !allowed.has(u))).toEqual([]);
  });

  it("has no fixed IST offset or fixture-time shortcuts", () => {
    for (const f of appFiles) {
      const text = readFileSync(f, "utf-8");
      expect(text, f).not.toMatch(/\+05:30['"`]|addMinutesToIstIso|FIXTURE_|computeCleanWindows/);
    }
  });

  it("calls fetch only in the engine loader, and no external host", () => {
    for (const f of appFiles) {
      const text = readFileSync(f, "utf-8");
      if (!f.endsWith(join("engine", "browserEngine.ts"))) expect(text, f).not.toMatch(/\bfetch\(/);
      expect(text, f).not.toMatch(/https?:\/\//);
    }
  });

  it("carries none of the AI Studio server template", () => {
    const pkg = readFileSync(join(appRoot, "package.json"), "utf-8");
    for (const dep of ["@google/genai", "express", "dotenv", "tsx"]) expect(pkg).not.toContain(`"${dep}"`);
    expect(readFileSync(join(srcDir, "App.tsx"), "utf-8")).not.toMatch(/Apache-2\.0/);
  });
});
