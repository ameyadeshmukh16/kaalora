/**
 * Cycle index functions for the solver (R0.5). Each returns a 0-based index at a UT Julian day.
 * Definitions follow brief section 6 and reference/generate_fixture.py (see panchang/elements.ts):
 * - tithi: sidereal Moon - Sun elongation / 12°, 0..29 (0 = Shukla Pratipada)
 * - lagna sign: sidereal ascendant (`swe_houses_ex`) / 30°, 0..11 (0 = Mesha)
 */
import { type Ephemeris, siderealAscendantDeg, siderealSunMoon } from "../ephemeris/sidereal.ts";
import type { SwissEph } from "../ephemeris/swe.ts";
import { karanaIndex, nakshatraIndex, signIndex, tithiIndex, yogaIndex } from "../panchang/elements.ts";
import type { AyanamshaId, Place } from "../types.ts";
import type { IndexFn } from "./solver.ts";

export type { Ephemeris } from "../ephemeris/sidereal.ts";

/**
 * Grid steps for the solver, in minutes. Each is far below the cycle's shortest span:
 * a tithi lasts at least ~19 h; a lagna sign at least ~1.5 h at Indian latitudes (shorter near the
 * poles, so places above ~60° need a finer step; to revisit with the place rules in R1).
 */
export const CYCLE_STEP_MINUTES = {
  tithi: 10,
  lagnaSign: 5,
  /** Shortest spans: karana ~9.5 h, tithi ~19 h, nakshatra and yoga ~20 h, Moon sign ~2 days. */
  element: 10,
} as const;

/** Panchang elements that run as spans over the day (Moon-driven). */
export type PanchangElement = "tithi" | "karana" | "nakshatra" | "yoga" | "moonSign";

const ELEMENT_INDEX: Record<PanchangElement, (sunDeg: number, moonDeg: number) => number> = {
  tithi: tithiIndex,
  karana: karanaIndex,
  nakshatra: (_sun, moon) => nakshatraIndex(moon),
  yoga: yogaIndex,
  moonSign: (_sun, moon) => signIndex(moon),
};

export function elementIndexFn(
  swe: SwissEph,
  element: PanchangElement,
  ayanamsha: AyanamshaId,
  ephemeris: Ephemeris = "SWIEPH",
): IndexFn {
  const index = ELEMENT_INDEX[element];
  return (jdUt) => {
    const { sunDeg, moonDeg } = siderealSunMoon(swe, jdUt, ayanamsha, ephemeris);
    return index(sunDeg, moonDeg);
  };
}

export function tithiIndexFn(
  swe: SwissEph,
  ayanamsha: AyanamshaId,
  ephemeris: Ephemeris = "SWIEPH",
): IndexFn {
  return (jdUt) => {
    const { sunDeg, moonDeg } = siderealSunMoon(swe, jdUt, ayanamsha, ephemeris);
    return tithiIndex(sunDeg, moonDeg);
  };
}

export function lagnaSignIndexFn(swe: SwissEph, place: Place, ayanamsha: AyanamshaId): IndexFn {
  return (jdUt) => signIndex(siderealAscendantDeg(swe, jdUt, place, ayanamsha));
}
