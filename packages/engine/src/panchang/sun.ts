/**
 * Sunrise and sunset under a declared convention (brief section 6, convention registry).
 * Every model is defined here, once, by its exact Swiss Ephemeris flags.
 */
import { SE_BODY, SE_RISE_TRANS, SEFLG } from "../ephemeris/constants.ts";
import type { SwissEph } from "../ephemeris/swe.ts";
import type { Place, SunriseModel } from "../types.ts";

export interface SunriseModelDef {
  id: SunriseModel;
  description: string;
  /** Bits OR-ed to SE_CALC_RISE / SE_CALC_SET. */
  bits: number;
  /** Used only when refraction is on (SUN-ASTRO). */
  atmosphere: { pressureHpa: number; temperatureC: number };
}

const STANDARD_ATMOSPHERE = { pressureHpa: 1013.25, temperatureC: 25 };

export const SUNRISE_MODELS: Record<SunriseModel, SunriseModelDef> = {
  "SUN-LIMB-NOREFR": {
    id: "SUN-LIMB-NOREFR",
    description:
      "Upper limb at the geometric horizon, no refraction (SE_BIT_NO_REFRACTION). Matches Kalnirnay.",
    bits: SE_RISE_TRANS.BIT_NO_REFRACTION,
    atmosphere: STANDARD_ATMOSPHERE,
  },
  "SUN-HINDU": {
    id: "SUN-HINDU",
    description: "Disc centre, no refraction, geocentric, ignoring ecliptic latitude (SE_BIT_HINDU_RISING).",
    bits: SE_RISE_TRANS.BIT_HINDU_RISING,
    atmosphere: STANDARD_ATMOSPHERE,
  },
  "SUN-ASTRO": {
    id: "SUN-ASTRO",
    description: "Upper limb with standard refraction, 1013.25 hPa, 25 °C (no extra bits).",
    bits: 0,
    atmosphere: STANDARD_ATMOSPHERE,
  },
};

export interface SunEventsJd {
  sunriseJdUt: number | null;
  sunsetJdUt: number | null;
  nextSunriseJdUt: number | null;
}

/**
 * First sunrise after `searchFromJdUt` (normally local midnight of the Hindu day's date), the
 * sunset after it, and the following sunrise. Null entries mean no rise/set (polar); later events
 * are then searched from the last known instant so one missing event does not hide the others.
 */
export function sunEvents(
  swe: SwissEph,
  searchFromJdUt: number,
  place: Place,
  model: SunriseModel,
  ephemeris: "SWIEPH" | "MOSHIER" = "SWIEPH",
): SunEventsJd {
  const find = (fromJd: number, event: number): number | null =>
    findSunEvent(swe, fromJd, place, model, ephemeris, event);
  const sunriseJdUt = find(searchFromJdUt, SE_RISE_TRANS.CALC_RISE);
  const sunsetJdUt = find(sunriseJdUt ?? searchFromJdUt, SE_RISE_TRANS.CALC_SET);
  const nextSunriseJdUt = find(sunsetJdUt ?? sunriseJdUt ?? searchFromJdUt, SE_RISE_TRANS.CALC_RISE);
  return { sunriseJdUt, sunsetJdUt, nextSunriseJdUt };
}

/**
 * First sunrise after `searchFromJdUt`, or null (polar). The Hindu day uses this from local midnight
 * for both its own sunrise and the next date's, so consecutive days share one exact boundary.
 */
export function sunriseAfter(
  swe: SwissEph,
  searchFromJdUt: number,
  place: Place,
  model: SunriseModel,
  ephemeris: "SWIEPH" | "MOSHIER" = "SWIEPH",
): number | null {
  return findSunEvent(swe, searchFromJdUt, place, model, ephemeris, SE_RISE_TRANS.CALC_RISE);
}

function findSunEvent(
  swe: SwissEph,
  fromJdUt: number,
  place: Place,
  model: SunriseModel,
  ephemeris: "SWIEPH" | "MOSHIER",
  event: number,
): number | null {
  const def = SUNRISE_MODELS[model];
  const epheFlags = ephemeris === "SWIEPH" ? SEFLG.SWIEPH : SEFLG.MOSEPH;
  const geo = { lonDeg: place.longitude, latDeg: place.latitude, altM: place.elevationM ?? 0 };
  return swe.riseTrans(fromJdUt, SE_BODY.SUN, epheFlags, event | def.bits, geo, def.atmosphere);
}
