/**
 * The KAALORA engine (contract `KaaloraEngine`, types.ts). R1.1: `moment()`; `day()` arrives in R1.2.
 * Every report carries a CalculationRecord naming the library, the ephemeris files actually used
 * (OD-1), the tzdb release, the conventions and the instant.
 */
import packageJson from "../package.json" with { type: "json" };
import { identifyEphemerisFiles } from "./ephemeris/files.ts";
import { siderealGrahas } from "./ephemeris/grahas.ts";
import {
  type Ephemeris,
  siderealAscendantDeg,
  siderealSunMoon,
  ephemerisFlag,
} from "./ephemeris/sidereal.ts";
import { type EphemerisSource, type LoadOptions, SwissEph } from "./ephemeris/swe.ts";
import {
  degreeInSign,
  karanaIndex,
  nakshatraIndex,
  padaOf,
  pakshaOf,
  signIndex,
  tithiIndex,
  yogaIndex,
} from "./panchang/elements.ts";
import { hinduDayAt, horaAt } from "./panchang/hinduDay.ts";
import { entryAt, named, RULES } from "./rules/ruleSet.ts";
import { BUNDLED_TZDB } from "./time/bundledTzdb.ts";
import { jdUtFromLocal } from "./time/local.ts";
import type { Tzdb } from "./time/tzdb.ts";
import type {
  CalculationRecord,
  Conventions,
  DayQuery,
  DayReport,
  EphemerisFile,
  GrahaPosition,
  KaaloraEngine,
  MomentQuery,
  MomentReport,
  Place,
} from "./types.ts";

export const ENGINE_VERSION: string = packageJson.version;

const DEFAULT_CONVENTIONS: Conventions = {
  ayanamsha: "LAHIRI",
  node: "MEAN",
  sunrise: "SUN-LIMB-NOREFR",
  ruleSetVersion: RULES.ruleSetVersion,
};

export interface EngineOptions extends LoadOptions {
  /** Defaults to the bundled IANA tzdb. */
  tzdb?: Tzdb;
  /** Clock for `computedAt`; injectable for tests. */
  now?: () => Date;
}

export class EngineNotReadyError extends Error {
  override name = "EngineNotReadyError";
}

export class Engine implements KaaloraEngine {
  private swe: SwissEph | null = null;
  private files: EphemerisFile[] = [];
  private readonly tzdb: Tzdb;
  private readonly now: () => Date;

  constructor(private readonly options: EngineOptions = {}) {
    this.tzdb = options.tzdb ?? BUNDLED_TZDB;
    this.now = options.now ?? (() => new Date());
  }

  async init(): Promise<void> {
    if (this.swe) return;
    this.files = identifyEphemerisFiles(this.options.ephemerisFiles ?? {});
    this.swe = await SwissEph.load(this.options);
  }

  defaults(): Conventions {
    return { ...DEFAULT_CONVENTIONS };
  }

  moment(q: MomentQuery): MomentReport {
    const swe = this.ready();
    const conventions = this.conventionsFor(q.conventions);
    const ephemeris: Ephemeris = this.files.length > 0 ? "SWIEPH" : "MOSHIER";
    const resolved = jdUtFromLocal(this.tzdb, q.place.timeZone, q.localDateTime);
    const jdUt = resolved.jdUt;

    const positions = siderealGrahas(swe, jdUt, {
      ayanamsha: conventions.ayanamsha,
      node: conventions.node,
      ephemeris,
    });
    const grahas: GrahaPosition[] = positions.grahas.map((g) => ({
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
    }));

    const {
      sunDeg,
      moonDeg,
      ephemerisUsed: sunMoonUsed,
    } = siderealSunMoon(swe, jdUt, conventions.ayanamsha, ephemeris);
    const ascDeg = siderealAscendantDeg(swe, jdUt, q.place, conventions.ayanamsha);
    const lagnaSign = signIndex(ascDeg);
    const day = hinduDayAt(swe, this.tzdb, q.place, jdUt, conventions.sunrise, ephemeris);
    const tithi = tithiIndex(sunDeg, moonDeg);

    const used = worst([positions.ephemerisUsed, sunMoonUsed]);
    return {
      query: q,
      grahas,
      lagna: {
        longitude: ascDeg,
        sign: named(RULES.rashi, lagnaSign),
        lord: entryAt(RULES.rashiLord, lagnaSign),
        degreeInSign: degreeInSign(ascDeg),
      },
      hora: horaAt(this.tzdb, q.place, day, jdUt),
      tithi: { ...named(RULES.tithi, tithi), paksha: pakshaOf(tithi) },
      nakshatra: named(RULES.nakshatra, nakshatraIndex(moonDeg)),
      yoga: named(RULES.yoga, yogaIndex(sunDeg, moonDeg)),
      karana: named(RULES.karana, karanaIndex(sunDeg, moonDeg)),
      moonSign: named(RULES.rashi, signIndex(moonDeg)),
      record: this.record(swe, conventions, q.place, used, {
        utcInstant: resolved.utcInstant,
        deltaTSeconds: swe.deltaTSeconds(jdUt, ephemerisFlag(ephemeris)),
      }),
    };
  }

  day(q: DayQuery): DayReport {
    this.ready();
    throw new Error(`engine.day() arrives in R1.2 (query ${q.localDate})`);
  }

  private ready(): SwissEph {
    if (!this.swe) throw new EngineNotReadyError("call init() first");
    return this.swe;
  }

  private conventionsFor(overrides: Partial<Conventions> | undefined): Conventions {
    const c = { ...DEFAULT_CONVENTIONS, ...overrides };
    if (c.ruleSetVersion !== RULES.ruleSetVersion) {
      throw new Error(`rule set ${c.ruleSetVersion} is not bundled (bundled: ${RULES.ruleSetVersion})`);
    }
    return c;
  }

  private record(
    swe: SwissEph,
    conventions: Conventions,
    place: Place,
    used: EphemerisSource,
    extra: Pick<CalculationRecord, "utcInstant" | "deltaTSeconds">,
  ): CalculationRecord {
    if (used === "JPL") throw new Error("JPL ephemeris files are not supported");
    return {
      engineVersion: ENGINE_VERSION,
      swissEphVersion: swe.version(),
      ephemeris: used,
      // Files only stand behind SWIEPH; a fallback to Moshier used none of them.
      ephemerisFiles: used === "SWIEPH" ? this.files.map((f) => ({ ...f })) : [],
      tzdbVersion: this.tzdb.version,
      ...extra,
      conventions,
      place,
      computedAt: this.now().toISOString(),
    };
  }
}

/** Moshier if any part fell back to it: the record must not overstate the source. */
function worst(sources: EphemerisSource[]): EphemerisSource {
  if (sources.includes("MOSHIER")) return "MOSHIER";
  return sources.includes("JPL") ? "JPL" : "SWIEPH";
}
