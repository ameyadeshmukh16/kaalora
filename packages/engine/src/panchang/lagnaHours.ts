/**
 * The hourly Lagna table (R2.3, contract v0.4): the Lagna at every whole local clock hour of the
 * Hindu day, and the grahas in the Lagna sign (whole-sign) at that instant. R2.5 (v0.5) adds the
 * minimum hourly analysis at the same instant: graha positions, the Lagnesh house and Graha Drishti.
 */
import type { EphemerisSource, SwissEph } from "../ephemeris/swe.ts";
import { type GrahaOptions, siderealGrahas } from "../ephemeris/grahas.ts";
import { siderealAscendantDeg } from "../ephemeris/sidereal.ts";
import { entryAt, named, RULES } from "../rules/ruleSet.ts";
import { civilFromDays } from "../time/civil.ts";
import { localFromJdUt, resolveLocalDateTime, wallSecondsOf } from "../time/local.ts";
import type { Tzdb } from "../time/tzdb.ts";
import type { LagnaHour, LagnaPosition, Place } from "../types.ts";
import { drishtiOf, lagneshHouseOf } from "./drishti.ts";
import { degreeInSign, signIndex } from "./elements.ts";
import { grahaPositionOf } from "./positions.ts";

const SECONDS_PER_HOUR = 3600;
const LOOKAHEAD_HOURS = 2;

const pad = (n: number): string => String(n).padStart(2, "0");

/** "YYYY-MM-DDTHH:00" for a whole number of wall hours since 1970. */
function wallHourString(wallHours: number): string {
  const days = Math.floor(wallHours / 24);
  const { year, month, day } = civilFromDays(days);
  return `${year}-${pad(month)}-${pad(day)}T${pad(wallHours - days * 24)}:00`;
}

/**
 * UT Julian days of every whole local hour in [fromJdUt, untilJdUt), in time order. Each wall hour
 * goes through the tzdb resolver: a spring-forward hour that does not exist has no row, and a
 * fall-back hour that happens twice has two.
 */
export function wholeLocalHours(tzdb: Tzdb, zone: string, fromJdUt: number, untilJdUt: number): number[] {
  const wallHoursAt = (jdUt: number): number =>
    Math.floor(wallSecondsOf(localFromJdUt(tzdb, zone, jdUt).localDateTime.slice(0, 19)) / SECONDS_PER_HOUR);
  const first = wallHoursAt(fromJdUt);
  const last = wallHoursAt(untilJdUt) + LOOKAHEAD_HOURS;
  const out: number[] = [];
  for (let h = first; h <= last; h++) {
    const r = resolveLocalDateTime(tzdb, zone, wallHourString(h));
    const instants = r.kind === "UNIQUE" ? [r.resolved] : r.kind === "AMBIGUOUS" ? [r.earlier, r.later] : [];
    for (const i of instants) if (i.jdUt >= fromJdUt && i.jdUt < untilJdUt) out.push(i.jdUt);
  }
  return out.sort((a, b) => a - b);
}

export function lagnaPositionOf(ascDeg: number): LagnaPosition {
  const sign = signIndex(ascDeg);
  return {
    longitude: ascDeg,
    sign: named(RULES.rashi, sign),
    lord: entryAt(RULES.rashiLord, sign),
    degreeInSign: degreeInSign(ascDeg),
  };
}

export function lagnaHoursOf(
  swe: SwissEph,
  tzdb: Tzdb,
  place: Place,
  fromJdUt: number,
  untilJdUt: number,
  opts: GrahaOptions,
): { rows: LagnaHour[]; ephemerisUsed: EphemerisSource[] } {
  const used: EphemerisSource[] = [];
  const rows = wholeLocalHours(tzdb, place.timeZone, fromJdUt, untilJdUt).map((jdUt): LagnaHour => {
    const lagna = lagnaPositionOf(siderealAscendantDeg(swe, jdUt, place, opts.ayanamsha));
    const positions = siderealGrahas(swe, jdUt, opts);
    used.push(positions.ephemerisUsed);
    const lagnaSign0 = lagna.sign.index - 1;
    const occupants = positions.grahas.map((g) => ({ graha: g.graha, sign0: signIndex(g.lonDeg) }));
    return {
      at: localFromJdUt(tzdb, place.timeZone, jdUt).instant,
      lagna,
      grahasInLagna: occupants.filter((o) => o.sign0 === lagnaSign0).map((o) => o.graha),
      grahas: positions.grahas.map(grahaPositionOf),
      lagneshHouse: lagneshHouseOf(occupants, lagnaSign0, lagna.lord),
      ...drishtiOf(occupants, lagnaSign0),
      classification: "CALCULATED",
    };
  });
  return { rows, ephemerisUsed: used };
}
