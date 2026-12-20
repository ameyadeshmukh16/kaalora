import { existsSync, readFileSync } from "node:fs";
import { SwissEph } from "../../src/ephemeris/swe.ts";
import { repoRoot } from "./fixtures.ts";

const wasmPath = `${repoRoot}packages/engine/wasm/swisseph.wasm`;
const epheDir = `${repoRoot}ephe/`;
export const SE1_FILES = ["sepl_18.se1", "semo_18.se1"] as const;

/** True when the .se1 files are present locally (they are not committed until R0.3). */
export const hasSe1Files = SE1_FILES.every((f) => existsSync(epheDir + f));

export function loadMoshier(): Promise<SwissEph> {
  return SwissEph.load({ wasmBinary: readFileSync(wasmPath) });
}

export function loadWithSe1(): Promise<SwissEph> {
  const ephemerisFiles = Object.fromEntries(SE1_FILES.map((f) => [f, readFileSync(epheDir + f)]));
  return SwissEph.load({ wasmBinary: readFileSync(wasmPath), ephemerisFiles });
}
