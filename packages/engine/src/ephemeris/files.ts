/**
 * Identity of the ephemeris data files the engine loaded (decision OD-1, contract v0.2).
 * The hash is computed from the bytes actually loaded; the manifest only adds a description.
 */
import type { EphemerisFile } from "../types.ts";
import { sha256Hex } from "./sha256.ts";

/** Known files by SHA-256 (see packages/engine/ephe/SOURCE.md). */
const KNOWN_FILES: Record<string, string> = {
  "9f057b316b1890a7f9340d0bf92db96edbab4939dbcc54762b62f6a70a059eb0":
    "Swiss Ephemeris se1 planets 1800-2400 from JPL DE441 (aloistr/swisseph bab4682)",
  "1ca07bd67c24374d77226180c20a4f9996cba013697894810518e7eb582ca4f7":
    "Swiss Ephemeris se1 Moon 1800-2400 from JPL DE441 (aloistr/swisseph cae9ecd)",
};

/** Name, SHA-256 and source of each file, sorted by name. Unknown files say so instead of guessing. */
export function identifyEphemerisFiles(files: Record<string, Uint8Array>): EphemerisFile[] {
  return Object.keys(files)
    .sort()
    .map((name) => {
      const bytes = files[name];
      if (!bytes) throw new Error(`missing bytes for ${name}`);
      const sha256 = sha256Hex(bytes);
      return { name, sha256, source: KNOWN_FILES[sha256] ?? "unknown" };
    });
}
