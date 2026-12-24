/**
 * Swiss Ephemeris constants used by the engine, copied from native/swisseph/swephexp.h (2.10.03).
 */
import type { AyanamshaId } from "../types.ts";

export const SE_BODY = {
  SUN: 0,
  MOON: 1,
  MERCURY: 2,
  VENUS: 3,
  MARS: 4,
  JUPITER: 5,
  SATURN: 6,
  MEAN_NODE: 10,
  TRUE_NODE: 11,
} as const;

export const SEFLG = {
  JPLEPH: 1,
  SWIEPH: 2,
  MOSEPH: 4,
  SPEED: 256,
  SIDEREAL: 64 * 1024,
} as const;

/** swe_rise_trans event selectors and modifier bits. */
export const SE_RISE_TRANS = {
  CALC_RISE: 1,
  CALC_SET: 2,
  BIT_GEOCTR_NO_ECL_LAT: 128,
  BIT_DISC_CENTER: 256,
  BIT_NO_REFRACTION: 512,
  /** SE_BIT_DISC_CENTER | SE_BIT_NO_REFRACTION | SE_BIT_GEOCTR_NO_ECL_LAT */
  BIT_HINDU_RISING: 256 | 512 | 128,
} as const;

/** House systems for swe_houses_ex, as the character code it expects. */
export const HOUSE_SYSTEM = {
  /** Whole sign ('W'). */
  WHOLE_SIGN: "W".charCodeAt(0),
} as const;

export const SEFLG_EPHMASK = SEFLG.JPLEPH | SEFLG.SWIEPH | SEFLG.MOSEPH;

/** Ayanamsha convention ID -> SE_SIDM_* mode. */
export const SID_MODE: Record<AyanamshaId, number> = {
  LAHIRI: 1,
  TRUE_CITRA: 27,
  LAHIRI_1940: 43,
  LAHIRI_VP285: 44,
  LAHIRI_ICRC: 46,
};
