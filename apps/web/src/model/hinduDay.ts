/**
 * Which Hindu day (sunrise to next sunrise) an instant belongs to, using only engine output:
 * the calendar date in the place's zone, or the previous date when the instant falls before that
 * date's sunrise (brief: a moment before sunrise belongs to the previous day).
 */
import { civilFromDays, daysFromCivil } from "@kaalora/engine/time/civil";
import type { DayReport, KaaloraEngine, Place } from "@kaalora/engine/types";
import { instantOfMs, wallDate } from "../time/zoned";

const pad = (n: number, width = 2): string => String(n).padStart(width, "0");

/** "YYYY-MM-DD" plus `days`, by the engine's proleptic Gregorian calendar arithmetic. */
export function addDays(date: string, days: number): string {
  const [y = 0, m = 1, d = 1] = date.split("-").map(Number);
  const { year, month, day } = civilFromDays(daysFromCivil(y, m, d) + days);
  return `${pad(year, 4)}-${pad(month)}-${pad(day)}`;
}

export interface HinduDaySelection {
  localDate: string;
  report: DayReport;
}

export function hinduDayAt(engine: KaaloraEngine, place: Place, epochMs: number): HinduDaySelection {
  const calendarDate = wallDate(instantOfMs(epochMs, place.timeZone), place.timeZone);
  const report = engine.day({ localDate: calendarDate, place });
  const sunrise = report.sun.sunrise;
  if (sunrise && epochMs < Date.parse(sunrise)) {
    const previous = addDays(calendarDate, -1);
    return { localDate: previous, report: engine.day({ localDate: previous, place }) };
  }
  return { localDate: calendarDate, report };
}
