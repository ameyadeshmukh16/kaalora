/**
 * The Hindu day (brief section 6): from a local date's sunrise to the next sunrise, with the weekday of
 * that date. A moment before sunrise belongs to the previous date's day. Horas divide daytime and
 * night into 12 equal parts each (TRADITIONAL_RULE), starting with the weekday lord.
 */
import type { Ephemeris } from "../ephemeris/sidereal.ts";
import type { SwissEph } from "../ephemeris/swe.ts";
import { entryAt, RULES } from "../rules/ruleSet.ts";
import { civilFromDays, daysFromCivil, weekdayOfDays } from "../time/civil.ts";
import { localFromJdUt, resolveLocalDateTime } from "../time/local.ts";
import type { Tzdb } from "../time/tzdb.ts";
import type { CleanWindow, Hora, Kalam, Place, SunriseModel } from "../types.ts";
import { sunEvents, sunriseAfter } from "./sun.ts";

export class NoSunriseError extends Error {
  override name = "NoSunriseError";
}

export interface HinduDay {
  localDate: string; // "YYYY-MM-DD" whose sunrise starts the day
  weekday: number; // 0 = Sunday
  sunriseJdUt: number;
  sunsetJdUt: number;
  nextSunriseJdUt: number;
}

const pad = (n: number): string => String(n).padStart(2, "0");

function dateString(days: number): string {
  const { year, month, day } = civilFromDays(days);
  return `${year}-${pad(month)}-${pad(day)}`;
}

function daysOf(localDate: string): number {
  const [y = 0, m = 0, d = 0] = localDate.split("-").map(Number);
  return daysFromCivil(y, m, d);
}

/** A UT instant at (or, inside a DST gap, just after) local midnight of `localDate`; a search start. */
function localMidnightJdUt(tzdb: Tzdb, zone: string, localDate: string): number {
  const r = resolveLocalDateTime(tzdb, zone, `${localDate}T00:00`);
  if (r.kind === "UNIQUE") return r.resolved.jdUt;
  if (r.kind === "AMBIGUOUS") return r.earlier.jdUt;
  const wallJdUt = daysOf(localDate) + 2440587.5;
  return wallJdUt - r.utoffAfterSeconds / 86400;
}

/** Sunrise, sunset and next sunrise for a local date; throws NoSunriseError when any is missing. */
export function hinduDayFor(
  swe: SwissEph,
  tzdb: Tzdb,
  place: Place,
  localDate: string,
  model: SunriseModel,
  ephemeris: Ephemeris,
): HinduDay {
  const ev = sunEvents(swe, localMidnightJdUt(tzdb, place.timeZone, localDate), place, model, ephemeris);
  // The next sunrise is the next date's own sunrise, found the same way (from its local midnight),
  // so this day ends exactly where the next one starts: two searches from different starting
  // points agree only to about a millisecond, which would leave a gap or overlap between days.
  const nextDate = dateString(daysOf(localDate) + 1);
  const nextSunriseJdUt = sunriseAfter(
    swe,
    localMidnightJdUt(tzdb, place.timeZone, nextDate),
    place,
    model,
    ephemeris,
  );
  if (
    ev.sunriseJdUt === null ||
    ev.sunsetJdUt === null ||
    nextSunriseJdUt === null ||
    nextSunriseJdUt <= ev.sunsetJdUt
  ) {
    throw new NoSunriseError(
      `no complete sunrise-sunset-sunrise at ${place.name} for ${localDate} (polar day or night)`,
    );
  }
  return {
    localDate,
    weekday: weekdayOfDays(daysOf(localDate)),
    sunriseJdUt: ev.sunriseJdUt,
    sunsetJdUt: ev.sunsetJdUt,
    nextSunriseJdUt,
  };
}

/** The Hindu day containing a UT instant. */
export function hinduDayAt(
  swe: SwissEph,
  tzdb: Tzdb,
  place: Place,
  jdUt: number,
  model: SunriseModel,
  ephemeris: Ephemeris,
): HinduDay {
  const localDate = localFromJdUt(tzdb, place.timeZone, jdUt).localDateTime.slice(0, 10);
  const day = hinduDayFor(swe, tzdb, place, localDate, model, ephemeris);
  if (jdUt >= day.sunriseJdUt) return day;
  return hinduDayFor(swe, tzdb, place, dateString(daysOf(localDate) - 1), model, ephemeris);
}

/** Hora number `n` (1..24) of a Hindu day, with instants in the place's local offset. */
export function horaOf(tzdb: Tzdb, place: Place, day: HinduDay, n: number): Hora {
  if (!Number.isInteger(n) || n < 1 || n > 24) throw new Error(`hora number must be 1..24, got ${n}`);
  const isDay = n <= 12;
  const startJd = isDay ? day.sunriseJdUt : day.sunsetJdUt;
  const lengthDays = isDay
    ? (day.sunsetJdUt - day.sunriseJdUt) / 12
    : (day.nextSunriseJdUt - day.sunsetJdUt) / 12;
  const k = isDay ? n - 1 : n - 13;
  const first = RULES.horaSequence.indexOf(entryAt(RULES.varaLord, day.weekday));
  const iso = (jd: number): string => localFromJdUt(tzdb, place.timeZone, jd).instant;
  return {
    number: n,
    lord: entryAt(RULES.horaSequence, (first + n - 1) % 7),
    start: iso(startJd + k * lengthDays),
    end: iso(startJd + (k + 1) * lengthDays),
    period: isDay ? "DAY" : "NIGHT",
    classification: "TRADITIONAL_RULE",
  };
}

const KALAM_KINDS = ["RAHU_KALAM", "YAMAGANDA", "GULIKA_KALAM"] as const;

/**
 * Rahu Kalam, Yamaganda and Gulika (TRADITIONAL_RULE): daytime in 8 equal segments, the segment
 * by weekday from the rule set.
 */
export function kalamsOf(tzdb: Tzdb, place: Place, day: HinduDay): Kalam[] {
  const segmentDays = (day.sunsetJdUt - day.sunriseJdUt) / 8;
  const iso = (jd: number): string => localFromJdUt(tzdb, place.timeZone, jd).instant;
  return KALAM_KINDS.map((kind) => {
    const segment = entryAt(RULES.kalamSegment[kind], day.weekday);
    return {
      kind,
      start: iso(day.sunriseJdUt + (segment - 1) * segmentDays),
      end: iso(day.sunriseJdUt + segment * segmentDays),
      segment,
      classification: "TRADITIONAL_RULE",
    };
  });
}

/**
 * Clean windows (TRADITIONAL_RULE): the daytime eighths that hold no kalam, with consecutive free
 * eighths joined. Boundaries use the kalams' own formula, so a window ends exactly where a kalam
 * starts.
 */
export function cleanWindowsOf(tzdb: Tzdb, place: Place, day: HinduDay): CleanWindow[] {
  const segmentDays = (day.sunsetJdUt - day.sunriseJdUt) / 8;
  const iso = (jd: number): string => localFromJdUt(tzdb, place.timeZone, jd).instant;
  const blocked = new Set(KALAM_KINDS.map((kind) => entryAt(RULES.kalamSegment[kind], day.weekday)));
  const runs: number[][] = [];
  for (let segment = 1; segment <= 8; segment++) {
    if (blocked.has(segment)) continue;
    const last = runs[runs.length - 1];
    if (last && last[last.length - 1] === segment - 1) last.push(segment);
    else runs.push([segment]);
  }
  return runs.map((segments) => {
    const first = segments[0] ?? 1;
    const lastSegment = segments[segments.length - 1] ?? first;
    return {
      start: iso(day.sunriseJdUt + (first - 1) * segmentDays),
      end: iso(day.sunriseJdUt + lastSegment * segmentDays),
      segments,
      classification: "TRADITIONAL_RULE",
    };
  });
}

/** The hora containing a UT instant within its Hindu day. */
export function horaAt(tzdb: Tzdb, place: Place, day: HinduDay, jdUt: number): Hora {
  if (jdUt < day.sunriseJdUt || jdUt >= day.nextSunriseJdUt) throw new Error("instant outside the Hindu day");
  // Clamp within the period: a float ratio just below 1 can round up to 12.
  const n =
    jdUt < day.sunsetJdUt
      ? Math.min(Math.floor(((jdUt - day.sunriseJdUt) / (day.sunsetJdUt - day.sunriseJdUt)) * 12) + 1, 12)
      : Math.min(
          Math.floor(((jdUt - day.sunsetJdUt) / (day.nextSunriseJdUt - day.sunsetJdUt)) * 12) + 13,
          24,
        );
  return horaOf(tzdb, place, day, n);
}
