/**
 * Cycle index functions for the solver (R0.5). Each returns a 0-based index at a UT Julian day.
 * Definitions follow brief section 6 and reference/generate_fixture.py:
 * - tithi: sidereal Moon - Sun elongation / 12°, 0..29 (0 = Shukla Pratipada)
 * - lagna sign: sidereal ascendant (`swe_houses_ex`, whole-sign) / 30°, 0..11 (0 = Mesha)
 */
import { HOUSE_SYSTEM, SE_BODY, SEFLG, SID_MODE } from "../ephemeris/constants.ts";
import { normalizeDeg } from "../ephemeris/grahas.ts";
import type { SwissEph } from "../ephemeris/swe.ts";
import type { AyanamshaId, Place } from "../types.ts";
import type { IndexFn } from "./solver.ts";

/**
 * Grid steps for the solver, in minutes. Each is far below the cycle's shortest span:
 * a tithi lasts at least ~19 h; a lagna sign at least ~1.5 h at Indian latitudes (shorter near the
 * poles, so places above ~60° need a finer step; to revisit with the place rules in R1).
 */
export const CYCLE_STEP_MINUTES = {
  tithi: 10,
  lagnaSign: 5,
} as const;

export type Ephemeris = "SWIEPH" | "MOSHIER";

const ephemerisFlag = (ephemeris: Ephemeris): number =>
  ephemeris === "SWIEPH" ? SEFLG.SWIEPH : SEFLG.MOSEPH;

/** Index of the `stepDeg` segment that `deg` (any real) falls in; `% count` guards a rounded 360. */
function stepIndex(deg: number, stepDeg: number, count: number): number {
  return Math.floor(normalizeDeg(deg) / stepDeg) % count;
}

export function tithiIndexFn(
  swe: SwissEph,
  ayanamsha: AyanamshaId,
  ephemeris: Ephemeris = "SWIEPH",
): IndexFn {
  const flags = ephemerisFlag(ephemeris) | SEFLG.SIDEREAL;
  return (jdUt) => {
    swe.setSiderealMode(SID_MODE[ayanamsha]);
    const sunDeg = swe.calcUt(jdUt, SE_BODY.SUN, flags).lonDeg;
    const moonDeg = swe.calcUt(jdUt, SE_BODY.MOON, flags).lonDeg;
    return stepIndex(moonDeg - sunDeg, 12, 30);
  };
}

export function lagnaSignIndexFn(swe: SwissEph, place: Place, ayanamsha: AyanamshaId): IndexFn {
  return (jdUt) => {
    swe.setSiderealMode(SID_MODE[ayanamsha]);
    const { ascendantDeg } = swe.housesEx(
      jdUt,
      SEFLG.SIDEREAL,
      place.latitude,
      place.longitude,
      HOUSE_SYSTEM.WHOLE_SIGN,
    );
    return stepIndex(ascendantDeg, 30, 12);
  };
}
