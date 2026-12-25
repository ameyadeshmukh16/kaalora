/**
 * JPL Horizons conformance fixture (R1.4), fetched once by reference/fetch_horizons.py.
 * Compares our WASM build's swe_calc() on the same TT Julian day: no Delta T model involved.
 */
import { readFileSync } from "node:fs";
import { SEFLG } from "../../src/ephemeris/constants.ts";
import type { SwissEph } from "../../src/ephemeris/swe.ts";
import { repoRoot } from "./fixtures.ts";

export interface HorizonsRow {
  jdTt: number;
  /** Quantity 1: astrometric RA/Dec, ICRF. */
  raIcrfDeg: number;
  decIcrfDeg: number;
  /** Quantity 31: apparent ecliptic of date (IAU76/80). */
  lonDeg: number;
  latDeg: number;
}

export interface HorizonsBody {
  horizonsCommand: string;
  sweBody: number;
  header: string[];
  rows: HorizonsRow[];
}

export interface HorizonsFixture {
  contract: Record<string, string>;
  horizons: { api: string; signature: { source: string; version: string }; retrievedAt: string };
  sample: { seed: number; count: number; jdTtFirst: number; jdTtLast: number };
  bodies: Record<string, HorizonsBody>;
}

export const horizonsPath = `${repoRoot}fixtures/horizons/horizons_de441.json`;

export function loadHorizons(): HorizonsFixture {
  return JSON.parse(readFileSync(horizonsPath, "utf-8")) as HorizonsFixture;
}

/** ours − Horizons longitude, linear fit against Julian centuries from J2000 (TT). */
export function linearFit(diffs: Difference[]): {
  slopeArcsecPerCentury: number;
  atJ2000Arcsec: number;
  maxResidualArcsec: number;
} {
  const xs = diffs.map((d) => (d.jdTt - 2451545) / 36525);
  const ys = diffs.map((d) => d.lonArcsec);
  const mean = (v: number[]): number => v.reduce((a, b) => a + b, 0) / v.length;
  const [mx, my] = [mean(xs), mean(ys)];
  const sxy = xs.reduce((a, x, i) => a + (x - mx) * ((ys[i] ?? 0) - my), 0);
  const sxx = xs.reduce((a, x) => a + (x - mx) ** 2, 0);
  const slope = sxy / sxx;
  const at0 = my - slope * mx;
  const maxResidualArcsec = Math.max(...xs.map((x, i) => Math.abs((ys[i] ?? 0) - (at0 + slope * x))));
  return { slopeArcsecPerCentury: slope, atJ2000Arcsec: at0, maxResidualArcsec };
}

export interface Difference {
  body: string;
  jdTt: number;
  /** ours − Horizons, arc-seconds; longitude wrapped to (−180°, 180°]. */
  lonArcsec: number;
  latArcsec: number;
  /** Great-circle separation of the astrometric ICRF positions, arc-seconds (frame-free check). */
  icrfArcsec: number;
  ephemerisUsed: string;
}

/** Default apparent, geocentric, tropical, true equinox of date: the contract's Swiss Ephemeris side. */
export const CONFORMANCE_FLAGS = SEFLG.SWIEPH;

/** swephexp.h 2.10.03: SEFLG_J2000, SEFLG_NOGDEFL, SEFLG_NOABERR, SEFLG_EQUATORIAL, SEFLG_ICRS. */
const J2000 = 32;
const NOGDEFL = 512;
const NOABERR = 1024;
const EQUATORIAL = 2 * 1024;
const ICRS = 128 * 1024;
/** Astrometric (light-time only) RA/Dec in ICRF, matching Horizons quantity 1: no precession or nutation model. */
export const ICRF_FLAGS = SEFLG.SWIEPH | J2000 | EQUATORIAL | ICRS | NOABERR | NOGDEFL;

const RAD = Math.PI / 180;
function separationArcsec(ra1Deg: number, dec1Deg: number, ra2Deg: number, dec2Deg: number): number {
  const [d1, d2, dra] = [dec1Deg * RAD, dec2Deg * RAD, (ra1Deg - ra2Deg) * RAD];
  const y = Math.hypot(
    Math.cos(d2) * Math.sin(dra),
    Math.cos(d1) * Math.sin(d2) - Math.sin(d1) * Math.cos(d2) * Math.cos(dra),
  );
  const x = Math.sin(d1) * Math.sin(d2) + Math.cos(d1) * Math.cos(d2) * Math.cos(dra);
  return (Math.atan2(y, x) / RAD) * 3600;
}

export function differences(swe: SwissEph, fixture: HorizonsFixture): Difference[] {
  const out: Difference[] = [];
  for (const [body, data] of Object.entries(fixture.bodies)) {
    for (const row of data.rows) {
      const ours = swe.calcTt(row.jdTt, data.sweBody, CONFORMANCE_FLAGS);
      const icrf = swe.calcTt(row.jdTt, data.sweBody, ICRF_FLAGS);
      out.push({
        body,
        jdTt: row.jdTt,
        lonArcsec: (((((ours.lonDeg - row.lonDeg) % 360) + 540) % 360) - 180) * 3600,
        latArcsec: (ours.latDeg - row.latDeg) * 3600,
        icrfArcsec: separationArcsec(icrf.lonDeg, icrf.latDeg, row.raIcrfDeg, row.decIcrfDeg),
        ephemerisUsed: ours.ephemerisUsed,
      });
    }
  }
  return out;
}
