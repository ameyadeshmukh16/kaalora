/**
 * Panchang elements as 0-based cycle indices from sidereal Sun and Moon longitudes (brief section 6,
 * reference/generate_fixture.py). Pure functions; the solver and the reports share them.
 */
import { normalizeDeg } from "../ephemeris/grahas.ts";

export const NAKSHATRA_SPAN_DEG = 360 / 27;
export const PADA_SPAN_DEG = 360 / 108;

/** Segment of `stepDeg` that `deg` falls in; `% count` guards a longitude that rounds to 360. */
export function segmentIndex(deg: number, stepDeg: number, count: number): number {
  return Math.floor(normalizeDeg(deg) / stepDeg) % count;
}

/** Moon - Sun elongation in [0, 360). */
export const elongationDeg = (sunDeg: number, moonDeg: number): number => normalizeDeg(moonDeg - sunDeg);

/** 0..29; 0 = Shukla Pratipada, 14 = Purnima, 29 = Amavasya. */
export const tithiIndex = (sunDeg: number, moonDeg: number): number =>
  segmentIndex(elongationDeg(sunDeg, moonDeg), 12, 30);

/** Half-tithi 0..59 (karana). */
export const karanaIndex = (sunDeg: number, moonDeg: number): number =>
  segmentIndex(elongationDeg(sunDeg, moonDeg), 6, 60);

/** 0..26 for any longitude (the Moon's gives the day's nakshatra). */
export const nakshatraIndex = (lonDeg: number): number => segmentIndex(lonDeg, NAKSHATRA_SPAN_DEG, 27);

/** 1..4 within the nakshatra. */
export const padaOf = (lonDeg: number): 1 | 2 | 3 | 4 =>
  ((Math.floor((normalizeDeg(lonDeg) % NAKSHATRA_SPAN_DEG) / PADA_SPAN_DEG) % 4) + 1) as 1 | 2 | 3 | 4;

/** 0..26 from the sum of the longitudes. */
export const yogaIndex = (sunDeg: number, moonDeg: number): number =>
  segmentIndex(sunDeg + moonDeg, NAKSHATRA_SPAN_DEG, 27);

/** Rashi 0..11 (0 = Mesha). */
export const signIndex = (lonDeg: number): number => segmentIndex(lonDeg, 30, 12);

export const degreeInSign = (lonDeg: number): number => normalizeDeg(lonDeg) % 30;

export const pakshaOf = (tithi: number): "SHUKLA" | "KRISHNA" => (tithi < 15 ? "SHUKLA" : "KRISHNA");
