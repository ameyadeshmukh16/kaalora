/**
 * Loads the KAALORA engine in the browser: the WASM module and the bundled .se1 ephemeris files
 * are fetched from the app's own origin (precached by the service worker, so this works offline).
 * The UI only renders what the engine returns.
 */
import { Engine } from "@kaalora/engine/engine";
import wasmUrl from "@kaalora/engine/wasm/swisseph.wasm?url";
import semoUrl from "@kaalora/engine/ephe/semo_18.se1?url";
import seplUrl from "@kaalora/engine/ephe/sepl_18.se1?url";

async function fetchBytes(url: string): Promise<Uint8Array> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  return new Uint8Array(await res.arrayBuffer());
}

/** A ready engine. Rejects if the WASM or the ephemeris files cannot be loaded (no silent Moshier). */
export async function loadBrowserEngine(): Promise<Engine> {
  const [wasmBinary, sepl, semo] = await Promise.all([
    fetchBytes(wasmUrl),
    fetchBytes(seplUrl),
    fetchBytes(semoUrl),
  ]);
  const engine = new Engine({ wasmBinary, ephemerisFiles: { "sepl_18.se1": sepl, "semo_18.se1": semo } });
  await engine.init();
  return engine;
}
