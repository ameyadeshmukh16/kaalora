/**
 * Any Time (R2.4): a wall time to the minute at any place, through engine.moment(). This module
 * only builds the query and sorts the engine's refusals into messages; every value shown comes
 * from the MomentReport.
 */
import { NoSunriseError } from "@kaalora/engine/engine";
import { LocalTimeError } from "@kaalora/engine/time/local";
import type { KaaloraEngine, MomentQuery, MomentReport, Place } from "@kaalora/engine/types";
import { isKnownZone } from "../time/zoned";

/** The query for a date ("YYYY-MM-DD") and clock ("HH:MM") at a place. */
export function anyTimeQuery(date: string, clock: string, place: Place): MomentQuery {
  return { localDateTime: `${date}T${clock}`, place };
}

/** Why the engine gave no report: a DST gap/overlap, a malformed time, or no sunrise (polar). */
export type AnyTimeError = { kind: "LOCAL_TIME" | "INVALID_TIME" | "NO_SUNRISE"; message: string };

export type AnyTimeResult = { report: MomentReport; error: null } | { report: null; error: AnyTimeError };

/** engine.moment(), with the refusals it can give for user input returned instead of thrown. */
export function anyTimeResult(engine: KaaloraEngine, query: MomentQuery): AnyTimeResult {
  try {
    return { report: engine.moment(query), error: null };
  } catch (e) {
    if (e instanceof LocalTimeError)
      return { report: null, error: { kind: "LOCAL_TIME", message: e.message } };
    if (e instanceof NoSunriseError)
      return { report: null, error: { kind: "NO_SUNRISE", message: e.message } };
    if (e instanceof Error && /invalid local date-time|must be YYYY/.test(e.message))
      return { report: null, error: { kind: "INVALID_TIME", message: e.message } };
    throw e;
  }
}

/** What the user typed for a place given by coordinates. */
export interface CustomPlaceInput {
  name: string;
  latitude: string;
  longitude: string;
  timeZone: string;
}

export type CustomPlaceField = "name" | "latitude" | "longitude" | "timeZone";
export type CustomPlaceResult =
  { place: Place; errors: CustomPlaceField[] } | { place: null; errors: CustomPlaceField[] };

/**
 * Decimal degrees, north and east positive. Also accepts a trailing hemisphere letter
 * ("19.567 N", "74.211E"; S and W make it negative) and a comma as the decimal mark.
 */
export function parseDegrees(text: string, positive: "N" | "E", negative: "S" | "W"): number | null {
  const m = /^\s*([+-]?\d+(?:[.,]\d+)?)\s*([NSEWnsew])?\s*$/.exec(text);
  if (!m?.[1]) return null;
  const value = Number(m[1].replace(",", "."));
  const hemi = m[2]?.toUpperCase();
  if (hemi && hemi !== positive && hemi !== negative) return null;
  if (hemi && value < 0) return null;
  return hemi === negative ? -value : value;
}

/** A Place from typed coordinates, or the fields that need fixing. */
export function customPlace(input: CustomPlaceInput): CustomPlaceResult {
  const errors: CustomPlaceField[] = [];
  const name = input.name.trim();
  const latitude = parseDegrees(input.latitude, "N", "S");
  const longitude = parseDegrees(input.longitude, "E", "W");
  if (name === "") errors.push("name");
  if (latitude === null || Math.abs(latitude) > 90) errors.push("latitude");
  if (longitude === null || Math.abs(longitude) > 180) errors.push("longitude");
  if (!isKnownZone(input.timeZone)) errors.push("timeZone");
  if (errors.length > 0 || latitude === null || longitude === null) return { place: null, errors };
  return {
    place: { name, latitude, longitude, elevationM: 0, timeZone: input.timeZone, source: "manual" },
    errors: [],
  };
}
