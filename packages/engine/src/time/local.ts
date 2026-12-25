/**
 * Local wall-clock time <-> UT instant through the bundled tzdb (R0.8, brief section 9).
 * A local time in a DST gap (nonexistent) or overlap (ambiguous) is never silently resolved:
 * `resolveLocalDateTime` reports it with the options, and `jdUtFromLocal` throws unless the caller
 * has chosen how to resolve an overlap.
 */
import type { CalculationRecord } from "../types.ts";
import { daysFromCivil, daysInMonth, civilFromDays, SECONDS_PER_DAY } from "./civil.ts";
import type { LocalTimeType, Tzdb, Zone } from "./tzdb.ts";

const JD_UNIX_EPOCH = 2440587.5;
/** Window searched for offsets around a wall time; no zone changes offset twice within it. */
const NEIGHBOURHOOD_SECONDS = 3 * SECONDS_PER_DAY;
const LOCAL_DATE_TIME = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/;

export interface ResolvedInstant {
  jdUt: number;
  /** ISO instant with the local offset, e.g. "2026-12-18T14:30:00+05:30" (UTC "Z" if the offset has seconds, e.g. LMT). */
  instant: string;
  utcInstant: string;
  utoffSeconds: number;
  isDst: boolean;
  abbreviation: string;
  zone: string;
  tzdbVersion: string;
}

export type LocalResolution =
  | { kind: "UNIQUE"; resolved: ResolvedInstant }
  /** Overlap: the wall time occurs twice; `earlier` is the first occurrence. */
  | { kind: "AMBIGUOUS"; earlier: ResolvedInstant; later: ResolvedInstant }
  /** Gap: the wall time does not occur; offsets in effect just before and after the gap. */
  | { kind: "NONEXISTENT"; utoffBeforeSeconds: number; utoffAfterSeconds: number };

export type AmbiguityChoice = "EARLIER" | "LATER";

export class LocalTimeError extends Error {
  override name = "LocalTimeError";
  constructor(
    message: string,
    readonly resolution: Exclude<LocalResolution, { kind: "UNIQUE" }>,
  ) {
    super(message);
  }
}

/** Seconds since 1970 of a wall-clock "YYYY-MM-DDTHH:mm[:ss]", read as if it were UTC. */
export function wallSecondsOf(localDateTime: string): number {
  const m = LOCAL_DATE_TIME.exec(localDateTime);
  if (!m) throw new Error(`local date-time must be YYYY-MM-DDTHH:mm[:ss], got "${localDateTime}"`);
  const [year = 0, month = 0, day = 0, hour = 0, minute = 0, second = 0] = m
    .slice(1)
    .map((v) => (v === undefined ? 0 : Number(v)));
  if (
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > daysInMonth(year, month) ||
    hour > 23 ||
    minute > 59 ||
    second > 59
  ) {
    throw new Error(`invalid local date-time "${localDateTime}"`);
  }
  return daysFromCivil(year, month, day) * SECONDS_PER_DAY + hour * 3600 + minute * 60 + second;
}

const pad = (n: number, width = 2): string => String(n).padStart(width, "0");

const MS_PER_DAY = SECONDS_PER_DAY * 1000;

/**
 * "YYYY-MM-DDTHH:mm:ss[.sss]" for seconds since 1970 (UTC-like wall seconds), rounded to the
 * millisecond first: a Julian day carries ~40 µs of float noise, so 04.9996 s must read 05.
 */
function formatWall(wallSeconds: number): string {
  const totalMs = Math.round(wallSeconds * 1000);
  const days = Math.floor(totalMs / MS_PER_DAY);
  const { year, month, day } = civilFromDays(days);
  const msOfDay = totalMs - days * MS_PER_DAY;
  const whole = Math.floor(msOfDay / 1000);
  const ms = msOfDay - whole * 1000;
  const base =
    `${year < 0 ? "-" : ""}${pad(Math.abs(year), 4)}-${pad(month)}-${pad(day)}` +
    `T${pad(Math.floor(whole / 3600))}:${pad(Math.floor((whole % 3600) / 60))}:${pad(whole % 60)}`;
  return ms > 0 ? `${base}.${pad(ms, 3)}` : base;
}

function formatOffset(utoffSeconds: number): string {
  const sign = utoffSeconds < 0 ? "-" : "+";
  const abs = Math.abs(utoffSeconds);
  return `${sign}${pad(Math.floor(abs / 3600))}:${pad(Math.floor((abs % 3600) / 60))}`;
}

function resolved(tzdb: Tzdb, zone: Zone, utSeconds: number, type: LocalTimeType): ResolvedInstant {
  const wholeMinutes = type.utoffSeconds % 60 === 0;
  const utcInstant = `${formatWall(utSeconds)}Z`;
  return {
    jdUt: utSeconds / SECONDS_PER_DAY + JD_UNIX_EPOCH,
    instant: wholeMinutes
      ? formatWall(utSeconds + type.utoffSeconds) + formatOffset(type.utoffSeconds)
      : utcInstant,
    utcInstant,
    utoffSeconds: type.utoffSeconds,
    isDst: type.isDst,
    abbreviation: type.abbreviation,
    zone: zone.name,
    tzdbVersion: tzdb.version,
  };
}

/** How a wall-clock time in `zoneName` maps to UT: one instant, two (overlap) or none (gap). */
export function resolveLocalDateTime(tzdb: Tzdb, zoneName: string, localDateTime: string): LocalResolution {
  const zone = tzdb.zone(zoneName);
  const wall = wallSecondsOf(localDateTime);
  // Offsets that could apply near this wall time, closed under "offset at wall - offset".
  const offsets = new Set<number>([
    zone.typeAt(wall - NEIGHBOURHOOD_SECONDS).utoffSeconds,
    zone.typeAt(wall + NEIGHBOURHOOD_SECONDS).utoffSeconds,
  ]);
  for (let grew = true; grew;) {
    grew = false;
    for (const o of [...offsets]) {
      const next = zone.typeAt(wall - o).utoffSeconds;
      if (!offsets.has(next)) {
        offsets.add(next);
        grew = true;
      }
    }
  }
  const valid = [...offsets]
    .filter((o) => zone.typeAt(wall - o).utoffSeconds === o)
    .map((o) => wall - o)
    .sort((a, b) => a - b);

  const at = (ut: number): ResolvedInstant => resolved(tzdb, zone, ut, zone.typeAt(ut));
  const [first, second] = valid;
  if (first !== undefined && second === undefined) return { kind: "UNIQUE", resolved: at(first) };
  if (first !== undefined && second !== undefined)
    return { kind: "AMBIGUOUS", earlier: at(first), later: at(second) };
  const sorted = [...offsets].sort((a, b) => a - b);
  // In a gap the clock jumps forward: from the smaller offset to the larger one.
  return {
    kind: "NONEXISTENT",
    utoffBeforeSeconds: sorted[0] ?? Number.NaN,
    utoffAfterSeconds: sorted.at(-1) ?? Number.NaN,
  };
}

/**
 * UT instant of a wall-clock time. Throws LocalTimeError for a nonexistent time, and for an
 * ambiguous one unless `ambiguity` says which occurrence is meant.
 */
export function jdUtFromLocal(
  tzdb: Tzdb,
  zoneName: string,
  localDateTime: string,
  ambiguity?: AmbiguityChoice,
): ResolvedInstant {
  const r = resolveLocalDateTime(tzdb, zoneName, localDateTime);
  switch (r.kind) {
    case "UNIQUE":
      return r.resolved;
    case "AMBIGUOUS":
      if (ambiguity) return ambiguity === "EARLIER" ? r.earlier : r.later;
      throw new LocalTimeError(`${localDateTime} occurs twice in ${zoneName} (DST overlap); choose one`, r);
    case "NONEXISTENT":
      throw new LocalTimeError(`${localDateTime} does not exist in ${zoneName} (DST gap)`, r);
  }
}

/** Wall-clock view of a UT instant in a zone. */
export function localFromJdUt(
  tzdb: Tzdb,
  zoneName: string,
  jdUt: number,
): ResolvedInstant & { localDateTime: string } {
  const zone = tzdb.zone(zoneName);
  // Round to the millisecond before choosing the offset, as the formatter does: a Julian day carries
  // ~40 µs of float noise, and an instant exactly at a DST change must not get the old offset.
  const utSeconds = Math.round((jdUt - JD_UNIX_EPOCH) * SECONDS_PER_DAY * 1000) / 1000;
  const type = zone.typeAt(utSeconds);
  return {
    ...resolved(tzdb, zone, utSeconds, type),
    localDateTime: formatWall(utSeconds + type.utoffSeconds),
  };
}

/** The time fields of a CalculationRecord for a resolved moment query. */
export function recordTimeFields(r: ResolvedInstant): Pick<CalculationRecord, "tzdbVersion" | "utcInstant"> {
  return { tzdbVersion: r.tzdbVersion, utcInstant: r.utcInstant };
}
