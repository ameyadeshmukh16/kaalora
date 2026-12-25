import { existsSync, readFileSync } from "node:fs";
import { SwissEph } from "../../src/ephemeris/swe.ts";
import { repoRoot } from "./fixtures.ts";

const wasmPath = `${repoRoot}packages/engine/wasm/swisseph.wasm`;
export const SE1_FILES = ["sepl_18.se1", "semo_18.se1"] as const;

/** Default .se1 folder; KAALORA_EPHE_DIR overrides it (e.g. to test another ephemeris build). */
export const defaultEpheDir = process.env.KAALORA_EPHE_DIR ?? `${repoRoot}packages/engine/ephe`;

export function hasSe1FilesIn(dir: string): boolean {
  return SE1_FILES.every((f) => existsSync(`${dir}/${f}`));
}

/** True when the .se1 files are present in the default folder. */
export const hasSe1Files = hasSe1FilesIn(defaultEpheDir);

export function loadMoshier(): Promise<SwissEph> {
  return SwissEph.load({ wasmBinary: readFileSync(wasmPath) });
}

export function loadWithSe1(dir: string = defaultEpheDir): Promise<SwissEph> {
  return SwissEph.load({ wasmBinary: wasmBytes(), ephemerisFiles: se1Bytes(dir) });
}

export const wasmBytes = (): Uint8Array => readFileSync(wasmPath);

export function se1Bytes(dir: string = defaultEpheDir): Record<string, Uint8Array> {
  return Object.fromEntries(SE1_FILES.map((f) => [f, readFileSync(`${dir}/${f}`)]));
}
