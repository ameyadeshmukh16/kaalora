/**
 * Wall-clock views of engine instants, in a place's IANA zone, through the engine's bundled tzdb
 * (never the browser's Intl data and never a fixed offset). Formatting only: no astronomy.
 */
import { BUNDLED_TZDB } from "@kaalora/engine/time/bundledTzdb";
import { instantFromJdUt, jdUtFromInstant } from "@kaalora/engine/time/julian";
import { jdUtFromLocal, localFromJdUt } from "@kaalora/engine/time/local";

const JD_UNIX_EPOCH = 2440587.5;
const MS_PER_DAY = 86_400_000;

const jdUtOfMs = (epochMs: number): number => epochMs / MS_PER_DAY + JD_UNIX_EPOCH;

/** "YYYY-MM-DDTHH:mm:ss[.sss]" wall time of an ISO instant in `timeZone`. */
export function wallOf(iso: string, timeZone: string): string {
  return localFromJdUt(BUNDLED_TZDB, timeZone, jdUtFromInstant(iso)).localDateTime;
}

/** "YYYY-MM-DD" local date of an ISO instant in `timeZone`. */
export const wallDate = (iso: string, timeZone: string): string => wallOf(iso, timeZone).slice(0, 10);

/** "HH:mm" local time of an ISO instant in `timeZone`. */
export const wallTime = (iso: string, timeZone: string): string => wallOf(iso, timeZone).slice(11, 16);

/** ISO instant (with the zone's offset, or UTC "Z" when the offset has seconds) for epoch milliseconds. */
export function instantOfMs(epochMs: number, timeZone: string): string {
  return localFromJdUt(BUNDLED_TZDB, timeZone, jdUtOfMs(epochMs)).instant;
}

/** ISO instant `minutes` after `iso`, expressed in `timeZone`. */
export function addMinutes(iso: string, minutes: number, timeZone: string): string {
  return instantOfMs(Date.parse(iso) + Math.round(minutes) * 60_000, timeZone);
}

/**
 * ISO instant of a wall time "YYYY-MM-DDTHH:mm" in `timeZone`. Throws the engine's LocalTimeError
 * for a time that does not exist or occurs twice (DST), instead of guessing.
 */
export function instantOfWall(localDateTime: string, timeZone: string): string {
  return jdUtFromLocal(BUNDLED_TZDB, timeZone, localDateTime).instant;
}

/** The bundled tzdb release, e.g. "2026f". */
export const TZDB_VERSION: string = BUNDLED_TZDB.version;

/** UTC ISO string of an ISO instant (for the calculation record). */
export const utcOf = (iso: string): string => instantFromJdUt(jdUtFromInstant(iso));

/** IANA zone names in the bundled tzdb (canonical, sorted), for a custom place. */
export const ZONE_NAMES: string[] = BUNDLED_TZDB.zoneNames();

/** Whether the bundled tzdb knows a zone name, canonical or a link (e.g. "Asia/Calcutta", "UTC"). */
export function isKnownZone(name: string): boolean {
  try {
    BUNDLED_TZDB.zone(name);
    return true;
  } catch {
    return false;
  }
}
