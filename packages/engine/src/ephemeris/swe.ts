/**
 * Typed adapter over the Swiss Ephemeris WebAssembly module.
 * This is the only file in the engine that touches the WASM module or its heap.
 */
import createSwissEph, { type SwissEphModule } from "../../wasm/swisseph.mjs";
import { SEFLG, SEFLG_EPHMASK } from "./constants.ts";

const ERR_BYTES = 256;
const EPHE_DIR = "/ephe";

export type EphemerisSource = "SWIEPH" | "MOSHIER" | "JPL";

export interface LoadOptions {
  /** WASM bytes (Node, tests). In the browser pass `locateFile` instead. */
  wasmBinary?: ArrayBuffer | Uint8Array;
  locateFile?: (path: string, prefix: string) => string;
  /** Swiss Ephemeris data files by name, e.g. { "sepl_18.se1": bytes }. Omit to use Moshier only. */
  ephemerisFiles?: Record<string, Uint8Array>;
}

export interface EclipticPosition {
  lonDeg: number;
  latDeg: number;
  distAu: number;
  lonSpeedDegPerDay: number;
  latSpeedDegPerDay: number;
  distSpeedAuPerDay: number;
  /** The ephemeris Swiss Ephemeris actually used (it falls back to Moshier silently if files are missing). */
  ephemerisUsed: EphemerisSource;
}

export interface HousePoints {
  /** House cusps 1-12 in degrees; index 0 is house 1. */
  cuspsDeg: number[];
  ascendantDeg: number;
  mcDeg: number;
}

/** swe_houses_ex fills cusps[0..12] (37 for Gauquelin) and ascmc[0..9]. */
const CUSP_DOUBLES = 37;
const ASCMC_DOUBLES = 10;

export class SwissEphError extends Error {
  override name = "SwissEphError";
}

function sourceOf(flags: number): EphemerisSource {
  if (flags & SEFLG.SWIEPH) return "SWIEPH";
  if (flags & SEFLG.JPLEPH) return "JPL";
  return "MOSHIER";
}

export class SwissEph {
  private readonly xxPtr: number;
  private readonly serrPtr: number;
  private readonly cuspsPtr: number;
  private readonly ascmcPtr: number;
  private sidMode: number | null = null;

  private constructor(
    private readonly m: SwissEphModule,
    /** Names of the ephemeris files written into the module's file system. */
    readonly ephemerisFiles: readonly string[],
  ) {
    this.xxPtr = m._malloc(6 * 8);
    this.serrPtr = m._malloc(ERR_BYTES);
    this.cuspsPtr = m._malloc(CUSP_DOUBLES * 8);
    this.ascmcPtr = m._malloc(ASCMC_DOUBLES * 8);
  }

  static async load(options: LoadOptions = {}): Promise<SwissEph> {
    const moduleOptions: Parameters<typeof createSwissEph>[0] = {};
    if (options.wasmBinary) moduleOptions.wasmBinary = options.wasmBinary;
    if (options.locateFile) moduleOptions.locateFile = options.locateFile;
    const m = await createSwissEph(moduleOptions);

    const names = Object.keys(options.ephemerisFiles ?? {});
    if (names.length > 0) {
      if (!m.FS.analyzePath(EPHE_DIR).exists) m.FS.mkdir(EPHE_DIR);
      for (const [name, bytes] of Object.entries(options.ephemerisFiles ?? {})) {
        m.FS.writeFile(`${EPHE_DIR}/${name}`, bytes);
      }
    }
    const swe = new SwissEph(m, names);
    swe.withString(EPHE_DIR, (ptr) => m._k_set_ephe_path(ptr));
    return swe;
  }

  /** Swiss Ephemeris library version, e.g. "2.10.03". */
  version(): string {
    this.m._k_version(this.serrPtr);
    return this.m.UTF8ToString(this.serrPtr);
  }

  /**
   * Sets the sidereal mode (SE_SIDM_*) used by calls with SEFLG_SIDEREAL. Setting a mode clears the
   * library's position cache, so a repeat of the current mode is skipped (solvers call this often).
   */
  setSiderealMode(sidMode: number): void {
    if (this.sidMode === sidMode) return;
    this.m._k_set_sid_mode(sidMode);
    this.sidMode = sidMode;
  }

  /** House cusps, ascendant and MC (`swe_houses_ex`); sidereal when `flags` has SEFLG_SIDEREAL. */
  housesEx(jdUt: number, flags: number, latDeg: number, lonDeg: number, houseSystem: number): HousePoints {
    const rc = this.m._k_houses_ex(jdUt, flags, latDeg, lonDeg, houseSystem, this.cuspsPtr, this.ascmcPtr);
    if (rc < 0) throw new SwissEphError(`swe_houses_ex failed at jdUt ${jdUt}`);
    const heap = this.m.HEAPF64;
    const cuspBase = this.cuspsPtr / 8;
    const ascmcBase = this.ascmcPtr / 8;
    const cuspsDeg = Array.from({ length: 12 }, (_, i) => heap[cuspBase + 1 + i] ?? Number.NaN);
    return {
      cuspsDeg,
      ascendantDeg: heap[ascmcBase] ?? Number.NaN,
      mcDeg: heap[ascmcBase + 1] ?? Number.NaN,
    };
  }

  /** Position of a body at a UT Julian day (`swe_calc_ut`). */
  calcUt(jdUt: number, body: number, flags: number): EclipticPosition {
    return this.readPosition(this.m._k_calc_ut(jdUt, body, flags, this.xxPtr, this.serrPtr), flags);
  }

  /** Position of a body at a TT Julian day (`swe_calc`); used for the JPL conformance test. */
  calcTt(jdTt: number, body: number, flags: number): EclipticPosition {
    return this.readPosition(this.m._k_calc_tt(jdTt, body, flags, this.xxPtr, this.serrPtr), flags);
  }

  /**
   * Next rise or set of a body after `jdUt` (`swe_rise_trans`). Returns the UT Julian day, or
   * null when the body does not rise/set (circumpolar, return code -2): an explicit state, never guessed.
   */
  riseTrans(
    jdUt: number,
    body: number,
    epheFlags: number,
    rsmi: number,
    geo: { lonDeg: number; latDeg: number; altM: number },
    atmosphere: { pressureHpa: number; temperatureC: number },
  ): number | null {
    const rc = this.m._k_rise_trans(
      jdUt,
      body,
      epheFlags,
      rsmi,
      geo.lonDeg,
      geo.latDeg,
      geo.altM,
      atmosphere.pressureHpa,
      atmosphere.temperatureC,
      this.xxPtr,
      this.serrPtr,
    );
    if (rc === -2) return null;
    if (rc < 0) throw new SwissEphError(this.m.UTF8ToString(this.serrPtr));
    return this.m.HEAPF64[this.xxPtr / 8] ?? Number.NaN;
  }

  /** Delta T (TT - UT) in seconds, consistent with the ephemeris selected by `flags`. */
  deltaTSeconds(jdUt: number, flags: number): number {
    return this.m._k_deltat_ex(jdUt, flags & SEFLG_EPHMASK, this.serrPtr) * 86400;
  }

  private readPosition(rc: number, requestedFlags: number): EclipticPosition {
    if (rc < 0) throw new SwissEphError(this.m.UTF8ToString(this.serrPtr));
    const base = this.xxPtr / 8;
    const heap = this.m.HEAPF64; // re-read: memory growth replaces the buffer
    const at = (i: number): number => heap[base + i] ?? Number.NaN;
    const ephemerisUsed = sourceOf(rc & SEFLG_EPHMASK || requestedFlags & SEFLG_EPHMASK);
    return {
      lonDeg: at(0),
      latDeg: at(1),
      distAu: at(2),
      lonSpeedDegPerDay: at(3),
      latSpeedDegPerDay: at(4),
      distSpeedAuPerDay: at(5),
      ephemerisUsed,
    };
  }

  private withString<T>(text: string, fn: (ptr: number) => T): T {
    const maxBytes = text.length * 4 + 1;
    const ptr = this.m._malloc(maxBytes);
    try {
      this.m.stringToUTF8(text, ptr, maxBytes);
      return fn(ptr);
    } finally {
      this.m._free(ptr);
    }
  }
}
