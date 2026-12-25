/**
 * R1.5: independent cross-check against Astronomy Engine (MIT, test-only dependency).
 * Astronomy Engine uses its own planetary model (VSOP87 truncated, lunar theory after Brown),
 * its own precession/nutation and its own Delta T, so it shares nothing with Swiss Ephemeris.
 * Expected agreement about 1 arc-minute (brief section 9); requirement 1.5 arc-minutes.
 */
import * as Astronomy from "astronomy-engine";
import { SE_BODY, SEFLG } from "../../src/ephemeris/constants.ts";
import { siderealSunMoon } from "../../src/ephemeris/sidereal.ts";
import type { SwissEph } from "../../src/ephemeris/swe.ts";
import type { GrahaId, MomentReport } from "../../src/types.ts";

/** The grahas Astronomy Engine can compute; Rahu and Ketu (mean node) have no counterpart there. */
export const AE_BODIES: Partial<Record<GrahaId, { ae: Astronomy.Body; swe: number }>> = {
  SUN: { ae: Astronomy.Body.Sun, swe: SE_BODY.SUN },
  MOON: { ae: Astronomy.Body.Moon, swe: SE_BODY.MOON },
  MERCURY: { ae: Astronomy.Body.Mercury, swe: SE_BODY.MERCURY },
  VENUS: { ae: Astronomy.Body.Venus, swe: SE_BODY.VENUS },
  MARS: { ae: Astronomy.Body.Mars, swe: SE_BODY.MARS },
  JUPITER: { ae: Astronomy.Body.Jupiter, swe: SE_BODY.JUPITER },
  SATURN: { ae: Astronomy.Body.Saturn, swe: SE_BODY.SATURN },
};

const J2000_JD = 2451545;
const RAD = Math.PI / 180;

/** Signed angle difference a − b in arc-seconds, wrapped to (−648000, 648000]. */
export const diffArcsec = (aDeg: number, bDeg: number): number =>
  (((((aDeg - bDeg) % 360) + 540) % 360) - 180) * 3600;

/** Apparent geocentric longitude, true ecliptic and equinox of date (ECT), from Astronomy Engine. */
export function aeLongitudeDeg(body: Astronomy.Body, time: Astronomy.AstroTime): number {
  return Astronomy.Ecliptic(Astronomy.GeoVector(body, time, true)).elon;
}

export const aeTimeFromJdTt = (jdTt: number): Astronomy.AstroTime =>
  Astronomy.AstroTime.FromTerrestrialTime(jdTt - J2000_JD);

export const aeTimeFromInstant = (iso: string): Astronomy.AstroTime => Astronomy.MakeTime(new Date(iso));

/**
 * Tropical ascendant from Astronomy Engine's apparent sidereal time and true obliquity, by the
 * textbook formula (local sidereal time θ, obliquity ε, latitude φ):
 * λ = atan2(cos θ, −(sin θ cos ε + tan φ sin ε)).
 */
export function aeAscendantDeg(time: Astronomy.AstroTime, latDeg: number, lonDeg: number): number {
  const theta = (Astronomy.SiderealTime(time) * 15 + lonDeg) * RAD;
  const eps = Astronomy.e_tilt(time).tobl * RAD;
  const lambda = Math.atan2(
    Math.cos(theta),
    -(Math.sin(theta) * Math.cos(eps) + Math.tan(latDeg * RAD) * Math.sin(eps)),
  );
  return (((lambda / RAD) % 360) + 360) % 360;
}

/** Delta T used by Astronomy Engine at this instant, seconds. */
export const aeDeltaTSeconds = (time: Astronomy.AstroTime): number => (time.tt - time.ut) * 86400;

export interface RawDifference {
  graha: GrahaId;
  jdTt: number;
  arcsec: number;
}

/** Raw ephemeris: our swe_calc (tropical, apparent of date) vs Astronomy Engine, same TT instant. */
export function rawDifferences(swe: SwissEph, jdTts: number[]): RawDifference[] {
  const out: RawDifference[] = [];
  for (const jdTt of jdTts) {
    const time = aeTimeFromJdTt(jdTt);
    for (const [graha, ids] of Object.entries(AE_BODIES) as Array<
      [GrahaId, { ae: Astronomy.Body; swe: number }]
    >) {
      const ours = swe.calcTt(jdTt, ids.swe, SEFLG.SWIEPH).lonDeg;
      out.push({ graha, jdTt, arcsec: diffArcsec(ours, aeLongitudeDeg(ids.ae, time)) });
    }
  }
  return out;
}

export interface PipelineDifference {
  point: GrahaId | "LAGNA";
  utcInstant: string;
  arcsec: number;
  /** Astronomy Engine Delta T − ours, seconds. */
  deltaTDiffSeconds: number;
  /**
   * The difference with the Delta T disagreement removed to first order: Astronomy Engine
   * evaluates the body at a TT later by deltaTDiffSeconds, i.e. speed × deltaTDiffSeconds further
   * along. The lagna depends on UT (sidereal time), not on Delta T, and is left as is.
   */
  arcsecDeltaTRemoved: number;
}

/**
 * Full pipeline: an engine.moment() report (wall time → tzdb → UT → Delta T → sidereal) turned
 * back to tropical with the ayanamsha the engine applied (our tropical − sidereal Sun at the same
 * UT), against Astronomy Engine at the report's UTC instant with its own Delta T.
 */
export function pipelineDifferences(swe: SwissEph, report: MomentReport, jdUt: number): PipelineDifference[] {
  const utcInstant = report.record.utcInstant ?? "";
  const time = aeTimeFromInstant(utcInstant);
  const tropicalSunDeg = swe.calcUt(jdUt, SE_BODY.SUN, SEFLG.SWIEPH).lonDeg;
  const ayanamshaDeg =
    tropicalSunDeg - siderealSunMoon(swe, jdUt, report.record.conventions.ayanamsha, "SWIEPH").sunDeg;
  const deltaTDiffSeconds = aeDeltaTSeconds(time) - (report.record.deltaTSeconds ?? Number.NaN);
  const out: PipelineDifference[] = [];
  for (const g of report.grahas) {
    const ids = AE_BODIES[g.graha];
    if (!ids) continue;
    const arcsec = diffArcsec(g.longitude + ayanamshaDeg, aeLongitudeDeg(ids.ae, time));
    const speedArcsecPerSecond = (g.speedDegPerDay * 3600) / 86400;
    out.push({
      point: g.graha,
      utcInstant,
      arcsec,
      deltaTDiffSeconds,
      arcsecDeltaTRemoved: arcsec + speedArcsecPerSecond * deltaTDiffSeconds,
    });
  }
  const { latitude, longitude } = report.query.place;
  const lagnaArcsec = diffArcsec(
    report.lagna.longitude + ayanamshaDeg,
    aeAscendantDeg(time, latitude, longitude),
  );
  out.push({
    point: "LAGNA",
    utcInstant,
    arcsec: lagnaArcsec,
    deltaTDiffSeconds,
    arcsecDeltaTRemoved: lagnaArcsec,
  });
  return out;
}
