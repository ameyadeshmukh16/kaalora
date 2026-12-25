/**
 * Contract graha positions from raw sidereal longitudes and speeds. `moment()` and the hourly Lagna
 * table share it, so the two can never disagree on sign, nakshatra, pada or motion.
 */
import type { RawGraha } from "../ephemeris/grahas.ts";
import { named, RULES } from "../rules/ruleSet.ts";
import type { GrahaPosition } from "../types.ts";
import { degreeInSign, nakshatraIndex, padaOf, signIndex } from "./elements.ts";

export function grahaPositionOf(g: RawGraha): GrahaPosition {
  return {
    graha: g.graha,
    longitude: g.lonDeg,
    sign: named(RULES.rashi, signIndex(g.lonDeg)),
    degreeInSign: degreeInSign(g.lonDeg),
    nakshatra: named(RULES.nakshatra, nakshatraIndex(g.lonDeg)),
    pada: padaOf(g.lonDeg),
    speedDegPerDay: g.lonSpeedDegPerDay,
    motion:
      Math.abs(g.lonSpeedDegPerDay) < RULES.stationarySpeedDegPerDay
        ? "STATIONARY"
        : g.lonSpeedDegPerDay < 0
          ? "RETROGRADE"
          : "DIRECT",
    classification: "CALCULATED",
  };
}
