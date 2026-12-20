#!/usr/bin/env node
/**
 * Builds the Swiss Ephemeris WebAssembly module in the pinned emsdk Docker image and records
 * BUILD_INFO.json (versions, flags, sha256 of outputs).
 *
 *   node packages/engine/native/build-wasm.mjs           # build into packages/engine/wasm and record hashes
 *   node packages/engine/native/build-wasm.mjs --check   # rebuild into a temp dir and compare with BUILD_INFO.json
 */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

// Pinned by digest so a rebuild uses the exact same toolchain bytes.
const EMSDK_IMAGE =
  "emscripten/emsdk:7.0.5@sha256:b65cf3fb6a6737d45401458342164e1e5a1f20b5917bc4dc6c445bae6a0f10c1";
const SWISSEPH_TAG = "v2.10.03";
const SWISSEPH_COMMIT = "175e1fcb3108bcd5c0d146c803f51dcf23508012";

const repoRoot = resolve(fileURLToPath(new URL("../../../", import.meta.url)));
const wasmDir = join(repoRoot, "packages/engine/wasm");
const check = process.argv.includes("--check");

const outDir = check ? mkdtempSync(join(repoRoot, ".wasm-check-")) : wasmDir;
const outRel = relative(repoRoot, outDir).split("\\").join("/");

const sha256 = (path) => createHash("sha256").update(readFileSync(path)).digest("hex");

try {
  execFileSync(
    "docker",
    [
      "run", "--rm",
      "-v", `${repoRoot}:/src`,
      "-w", "/src",
      "-e", `OUT_DIR=${outRel}`,
      EMSDK_IMAGE,
      "bash", "packages/engine/native/build.sh",
    ],
    { stdio: "inherit" },
  );

  const outputs = Object.fromEntries(
    ["swisseph.mjs", "swisseph.wasm"].map((f) => {
      const buf = readFileSync(join(outDir, f));
      return [f, { sha256: sha256(join(outDir, f)), bytes: buf.length }];
    }),
  );

  if (check) {
    const recorded = JSON.parse(readFileSync(join(wasmDir, "BUILD_INFO.json"), "utf-8")).outputs;
    let ok = true;
    for (const [f, info] of Object.entries(outputs)) {
      const same = recorded[f]?.sha256 === info.sha256;
      console.log(`${same ? "OK  " : "DIFF"} ${f} ${info.sha256}${same ? "" : ` (recorded ${recorded[f]?.sha256})`}`);
      ok &&= same;
    }
    if (!ok) process.exitCode = 1;
  } else {
    const info = {
      swissEph: { version: "2.10.03", tag: SWISSEPH_TAG, commit: SWISSEPH_COMMIT, licence: "AGPL-3.0" },
      emsdkImage: EMSDK_IMAGE,
      emcc: readFileSync(join(outDir, ".emcc-version"), "utf-8").trim(),
      buildScript: "packages/engine/native/build.sh",
      outputs,
    };
    writeFileSync(join(wasmDir, "BUILD_INFO.json"), JSON.stringify(info, null, 2) + "\n");
    console.log(JSON.stringify(info, null, 2));
  }
} finally {
  if (check) rmSync(outDir, { recursive: true, force: true });
}
