import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { Engine } from "@kaalora/engine/engine";

const engineDir = fileURLToPath(new URL("../../../packages/engine/", import.meta.url));

/** The real engine with the bundled WASM and .se1 files, as the browser loads it. */
export async function loadEngine(): Promise<Engine> {
  const engine = new Engine({
    wasmBinary: readFileSync(`${engineDir}wasm/swisseph.wasm`),
    ephemerisFiles: {
      "sepl_18.se1": readFileSync(`${engineDir}ephe/sepl_18.se1`),
      "semo_18.se1": readFileSync(`${engineDir}ephe/semo_18.se1`),
    },
  });
  await engine.init();
  return engine;
}
