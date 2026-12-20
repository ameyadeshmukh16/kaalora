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

export const SEFLG_EPHMASK = SEFLG.JPLEPH | SEFLG.SWIEPH | SEFLG.MOSEPH;

/** Ayanamsha convention ID -> SE_SIDM_* mode. */
export const SID_MODE: Record<AyanamshaId, number> = {
  LAHIRI: 1,
  TRUE_CITRA: 27,
  LAHIRI_1940: 43,
  LAHIRI_VP285: 44,
  LAHIRI_ICRC: 46,
};
