/** Sidereal Sun/Moon longitudes and the sidereal ascendant, shared by reports and the solver. */
import type { AyanamshaId, Place } from "../types.ts";
import { HOUSE_SYSTEM, SE_BODY, SEFLG, SID_MODE } from "./constants.ts";
import type { EphemerisSource, SwissEph } from "./swe.ts";

export type Ephemeris = "SWIEPH" | "MOSHIER";

export const ephemerisFlag = (ephemeris: Ephemeris): number =>
  ephemeris === "SWIEPH" ? SEFLG.SWIEPH : SEFLG.MOSEPH;

export interface SunMoon {
  sunDeg: number;
  moonDeg: number;
  ephemerisUsed: EphemerisSource;
}

export function siderealSunMoon(
  swe: SwissEph,
  jdUt: number,
  ayanamsha: AyanamshaId,
  ephemeris: Ephemeris,
): SunMoon {
  swe.setSiderealMode(SID_MODE[ayanamsha]);
  const flags = ephemerisFlag(ephemeris) | SEFLG.SIDEREAL;
  const sun = swe.calcUt(jdUt, SE_BODY.SUN, flags);
  const moon = swe.calcUt(jdUt, SE_BODY.MOON, flags);
  const ephemerisUsed =
    sun.ephemerisUsed === "MOSHIER" || moon.ephemerisUsed === "MOSHIER" ? "MOSHIER" : sun.ephemerisUsed;
  return { sunDeg: sun.lonDeg, moonDeg: moon.lonDeg, ephemerisUsed };
}

/** Sidereal ascendant (degrees) via `swe_houses_ex`; the house system does not affect the ascendant. */
export function siderealAscendantDeg(
  swe: SwissEph,
  jdUt: number,
  place: Place,
  ayanamsha: AyanamshaId,
): number {
  swe.setSiderealMode(SID_MODE[ayanamsha]);
  return swe.housesEx(jdUt, SEFLG.SIDEREAL, place.latitude, place.longitude, HOUSE_SYSTEM.WHOLE_SIGN)
    .ascendantDeg;
}
