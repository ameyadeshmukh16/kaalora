/**
 * KAALORA engine API contract (v0.5, R0/R1/R2 scope). v0.2: CalculationRecord.ephemerisFiles (OD-1).
 * v0.3: DayReport.cleanWindows (primary-user review of R1.6).
 * v0.4: DayReport.lagnaHours, the hourly Lagna table with grahas in the Lagna (R2.3); the Lagna
 * position type is named (LagnaPosition), same shape as before.
 * v0.5: the minimum hourly analysis (R2.5, contents agreed with the primary user): each LagnaHour
 * also carries the 9 graha positions, the Lagnesh house and Graha Drishti (Drishti, GrahaDrishti);
 * DayReport.drishtiRules names the aspect rule table.
 *
 * This file is the single interface between the calculation engine and every consumer:
 * the web UI (including components generated in Google AI Studio), tests, and any later MCP server.
 * Changing it is a logged decision (discovery/STATUS.md). The UI must never compute astrology itself.
 *
 * Conventions:
 * - All instants are ISO 8601 strings with an explicit offset, e.g. "2026-12-18T14:30:00+05:30".
 * - Longitudes are sidereal degrees in [0, 360) unless the field name says tropical.
 * - `raw` fields keep full precision; UI rounds for display only.
 * - Every result carries a CalculationRecord so it can be reproduced.
 */

// ---------- Inputs ----------

export interface Place {
  name: string;               // display name, e.g. "Mumbai"
  latitude: number;           // degrees, north positive
  longitude: number;          // degrees, east positive
  elevationM?: number;        // default 0
  timeZone: string;           // IANA zone ID, e.g. "Asia/Kolkata"
  source: "gazetteer" | "search" | "manual";
}

export type AyanamshaId = "LAHIRI" | "LAHIRI_ICRC" | "LAHIRI_1940" | "LAHIRI_VP285" | "TRUE_CITRA";
export type NodeType = "MEAN" | "TRUE";
export type SunriseModel = "SUN-LIMB-NOREFR" | "SUN-HINDU" | "SUN-ASTRO";

export interface Conventions {
  ayanamsha: AyanamshaId;     // default LAHIRI (pilot evidence)
  node: NodeType;             // default MEAN (to be confirmed with the primary user)
  sunrise: SunriseModel;      // default SUN-LIMB-NOREFR (matches Kalnirnay, Mumbai edition)
  ruleSetVersion: string;     // e.g. "rules-2026.12.0"
}

export interface MomentQuery {
  localDateTime: string;      // wall-clock "YYYY-MM-DDTHH:mm[:ss]" in place.timeZone
  place: Place;
  conventions?: Partial<Conventions>;
}

export interface DayQuery {
  localDate: string;          // "YYYY-MM-DD"; the Hindu day runs from this date's sunrise to the next sunrise
  place: Place;
  conventions?: Partial<Conventions>;
}

// ---------- Shared ----------

export type GrahaId = "SUN" | "MOON" | "MARS" | "MERCURY" | "JUPITER" | "VENUS" | "SATURN" | "RAHU" | "KETU";
export type Classification = "CALCULATED" | "TRADITIONAL_RULE";

export interface Named {
  index: number;              // 1-based index in its cycle (e.g. nakshatra 1..27, tithi 1..30)
  id: string;                 // stable English key, e.g. "ROHINI"
  label: { en: string; mr: string }; // fixed lookup tables, never LLM output
}

export interface Span<T> {
  value: T;
  start: string;              // ISO instant (may be before the queried day)
  end: string;                // ISO instant; half-open [start, end)
  classification: Classification;
}

/** An ephemeris data file the calculation actually used (v0.2, decision OD-1). */
export interface EphemerisFile {
  name: string;                       // e.g. "sepl_18.se1"
  sha256: string;                     // of the bytes loaded, computed by the engine at load time
  source: string;                     // e.g. "Swiss Ephemeris se1 from JPL DE441 (aloistr/swisseph bab4682)"; "unknown" if not in the engine's manifest
}

export interface CalculationRecord {
  engineVersion: string;              // KAALORA engine version
  swissEphVersion: string;            // e.g. "2.10.03"
  ephemeris: "SWIEPH" | "MOSHIER";
  ephemerisFiles: EphemerisFile[];    // data files behind `ephemeris`; empty for MOSHIER (v0.2, OD-1)
  tzdbVersion: string;                // from the bundled tzdb, e.g. "2026a"
  utcInstant?: string;                // for moment queries
  deltaTSeconds?: number;
  conventions: Conventions;
  place: Place;
  computedAt: string;
}

// ---------- Outputs ----------

export interface GrahaPosition {
  graha: GrahaId;
  longitude: number;                  // sidereal, raw
  sign: Named;                        // rashi 1..12
  degreeInSign: number;               // 0..30
  nakshatra: Named;
  pada: 1 | 2 | 3 | 4;
  speedDegPerDay: number;
  motion: "DIRECT" | "RETROGRADE" | "STATIONARY";
  classification: "CALCULATED";
}

export interface Panchang {
  vara: Named;                        // weekday of the Hindu day (from sunrise)
  tithi: Span<Named & { paksha: "SHUKLA" | "KRISHNA" }>[];   // all tithis touching the Hindu day
  nakshatra: Span<Named>[];
  yoga: Span<Named>[];
  karana: Span<Named>[];
  moonSign: Span<Named>[];
  sunSign: Named;
}

export interface SunTimes {
  sunrise: string | null;             // null = no rise (polar); explicit state, never guessed
  sunset: string | null;
  nextSunrise: string | null;
  model: SunriseModel;
}

export interface Hora {
  number: number;                     // 1..24
  lord: GrahaId;
  start: string;
  end: string;
  period: "DAY" | "NIGHT";
  classification: "TRADITIONAL_RULE";
}

export interface Kalam {
  kind: "RAHU_KALAM" | "YAMAGANDA" | "GULIKA_KALAM";
  start: string;
  end: string;
  segment: number;                    // 1..8 of daytime
  classification: "TRADITIONAL_RULE";
}

/**
 * Daytime outside Rahu Kalam, Yamaganda and Gulika (v0.3): a run of consecutive free eighths of
 * sunrise to sunset. Together with the kalams the windows cover daytime exactly once.
 */
export interface CleanWindow {
  start: string;
  end: string;
  segments: number[];                 // the free segments 1..8 of daytime it covers, ascending
  classification: "TRADITIONAL_RULE";
}

export interface LagnaSpan {
  sign: Named;
  lord: GrahaId;                      // Lagnesh
  start: string;                      // exact change time (solver precision 1 s)
  end: string;
  classification: "CALCULATED";
}

/** The sidereal ascendant at an instant. */
export interface LagnaPosition {
  longitude: number;
  sign: Named;
  lord: GrahaId;                      // Lagnesh
  degreeInSign: number;
}

/**
 * One aspect a graha casts (v0.5), whole sign: it falls on the whole `nth` sign counted from the
 * graha's own sign (own sign = 1st), under the bundled rule table (DayReport.drishtiRules).
 */
export interface Drishti {
  from: GrahaId;
  nth: number;                        // 3, 4, 5, 7, 8, 9 or 10 under PARASHARI-WHOLE-SIGN-1
  sign: Named;                        // the sign that receives the aspect
  house: number;                      // that sign counted from the Lagna sign (Lagna = 1), 1..12
  grahas: GrahaId[];                  // grahas occupying that sign, fixed order SUN..KETU; may be empty
  classification: "TRADITIONAL_RULE";
}

/** One graha aspecting another (v0.5): a Drishti whose sign holds `to`. */
export interface GrahaDrishti {
  from: GrahaId;
  to: GrahaId;
  nth: number;
  classification: "TRADITIONAL_RULE";
}

/**
 * One row of the hourly Lagna table (v0.4): the Lagna at a whole local clock hour and the grahas
 * in the Lagna sign at that instant (whole-sign: a graha is "in the Lagna" when it occupies the
 * same sidereal sign). v0.5 adds the minimum hourly analysis at the same instant.
 */
export interface LagnaHour {
  at: string;                         // a whole local hour within the Hindu day
  lagna: LagnaPosition;
  grahasInLagna: GrahaId[];           // fixed order SUN..KETU; may be empty
  grahas: GrahaPosition[];            // 9 entries, fixed order SUN..KETU, at `at` (v0.5)
  lagneshHouse: number;               // house the Lagna lord occupies, counted from the Lagna (1..12, whole sign) (v0.5)
  drishti: Drishti[];                 // every aspect cast, by graha SUN..KETU then nth (v0.5)
  lagnaDrishti: GrahaId[];            // grahas aspecting the Lagna sign (house 1), fixed order (v0.5)
  grahaDrishti: GrahaDrishti[];       // graha-to-graha aspects, by from, then nth, then to (v0.5)
  classification: "CALCULATED";
}

export interface DayReport {
  query: DayQuery;
  sun: SunTimes;
  panchang: Panchang;
  horas: Hora[];                      // 24 contiguous entries, sunrise to next sunrise
  kalams: Kalam[];
  cleanWindows: CleanWindow[];        // daytime minus the kalams, in time order (v0.3)
  lagnaSpans: LagnaSpan[];            // covering sunrise to next sunrise
  lagnaHours: LagnaHour[];            // every whole local hour in [sunrise, next sunrise), in time order (v0.4)
  drishtiRules: string;               // id of the aspect rule table behind lagnaHours[].drishti, e.g. "PARASHARI-WHOLE-SIGN-1" (v0.5)
  record: CalculationRecord;
}

export interface MomentReport {
  query: MomentQuery;
  grahas: GrahaPosition[];            // 9 entries, fixed order SUN..KETU
  lagna: LagnaPosition;
  hora: Hora;
  tithi: Named & { paksha: "SHUKLA" | "KRISHNA" };
  nakshatra: Named;                   // Moon
  yoga: Named;
  karana: Named;
  moonSign: Named;
  record: CalculationRecord;
}

/** Compare view: one reference source value next to ours. */
export interface Comparison {
  field: string;                      // e.g. "panchang.tithi[0].end"
  ours: string | number;
  reference: { source: "KALNIRNAY_MUM" | "ASTROSAGE" | "DRIK" | string; value: string | number };
  differenceMinutes?: number;
  status: "MATCH" | "EXPLAINED" | "PARTLY_EXPLAINED" | "UNRESOLVED" | "LIKELY_TRANSCRIPTION";
  explanation?: string;               // only when a convention sweep reproduced the reference
}

// ---------- Engine surface ----------

export interface KaaloraEngine {
  init(): Promise<void>;              // loads WASM and ephemeris; must work offline once cached
  moment(q: MomentQuery): MomentReport;
  day(q: DayQuery): DayReport;
  defaults(): Conventions;
}
