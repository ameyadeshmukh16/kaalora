/**
 * Display formatting of engine output. No astronomy or astrology here: times are read in the
 * place's zone through the engine's tzdb (time/zoned.ts), and numbers are only rounded for display.
 */
import type { Language } from "../i18n/strings";
import { UI_STRINGS } from "../i18n/strings";
import { wallDate, wallTime } from "../time/zoned";

/**
 * Format an ISO instant as HH:mm in `timeZone`, with "(next day)" when its local date falls after
 * the Hindu day's calendar date (handoff rule 2).
 */
export function formatTimeWithDay(
  iso: string | null,
  baseDate: string,
  timeZone: string,
  lang: Language,
  options?: { showPrevDay?: boolean },
): { time: string; dayNote: string | null; isNextDay: boolean; isPrevDay: boolean } {
  if (!iso) {
    return { time: "—", dayNote: null, isNextDay: false, isPrevDay: false };
  }
  const datePart = wallDate(iso, timeZone);
  const time = wallTime(iso, timeZone);
  const isNextDay = datePart > baseDate;
  const isPrevDay = datePart < baseDate;

  let dayNote: string | null = null;
  if (isNextDay) {
    dayNote = UI_STRINGS.common.nextDay[lang];
  } else if (isPrevDay && options?.showPrevDay) {
    dayNote = UI_STRINGS.common.prevDay[lang];
  }
  return { time, dayNote, isNextDay, isPrevDay };
}

/** "HH:mm" plus the next-day note as plain text (for copied summaries). */
export function timeWithDayText(
  iso: string | null,
  baseDate: string,
  timeZone: string,
  lang: Language,
): string {
  const f = formatTimeWithDay(iso, baseDate, timeZone, lang);
  return f.dayNote ? `${f.time} ${f.dayNote}` : f.time;
}

/**
 * Format a YYYY-MM-DD date string into a readable almanac heading with Western digits.
 * Uses pure lookup arrays so it never shifts across timezones.
 */
const MONTHS_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTHS_MR = [
  "जानेवारी",
  "फेब्रुवारी",
  "मार्च",
  "एप्रिल",
  "मे",
  "जून",
  "जुलै",
  "ऑगस्ट",
  "सप्टेंबर",
  "ऑक्टोबर",
  "नोव्हेंबर",
  "डिसेंबर",
]; // for review

export function formatLocalDate(dateStr: string, lang: Language): string {
  const parts = dateStr.split("-");
  if (parts.length !== 3) return dateStr;
  const [year = "", monthPart = "", dayPart = ""] = parts;
  const monthIdx = Number(monthPart) - 1;
  const day = Number(dayPart);
  const month = lang === "mr" ? (MONTHS_MR[monthIdx] ?? monthPart) : (MONTHS_EN[monthIdx] ?? monthPart);
  return `${day} ${month} ${year}`;
}

/**
 * Format a degree value (e.g. degree in sign, 0..30) as `D° MM'` with Western digits, rounded to
 * the arc-minute. Handles the carry so 59.9' becomes +1° 00' rather than D° 60'.
 */
export function formatDegreeMinute(value: number): string {
  const clamped = Math.max(0, value);
  let deg = Math.floor(clamped);
  let min = Math.round((clamped - deg) * 60);
  if (min >= 60) {
    deg += 1;
    min = 0;
  }
  return `${deg}° ${String(min).padStart(2, "0")}'`;
}

/**
 * `D° MM' SS"` for a degree within a sign (the hourly analysis's exact degree). Truncated, not
 * rounded, at the arc-second, so a graha at 29° 59' 59.7" never reads as 30° (the next sign).
 */
export function formatDegreeMinuteSecond(value: number): string {
  const totalSeconds = Math.floor(Math.max(0, value) * 3600 + 1e-7);
  const deg = Math.floor(totalSeconds / 3600);
  const min = Math.floor((totalSeconds % 3600) / 60);
  const sec = totalSeconds % 60;
  return `${deg}° ${String(min).padStart(2, "0")}' ${String(sec).padStart(2, "0")}"`;
}

/**
 * "7th" / "7वी": the count in an aspect ("Saturn's 10th"). Marathi uses the feminine ordinal of
 * दृष्टी: 1ली, 2री, 3री, 4थी, then वी (for review by the primary user).
 */
export function formatOrdinal(n: number, lang: Language): string {
  if (lang === "mr")
    return `${n}${({ 1: "ली", 2: "री", 3: "री", 4: "थी" } as Record<number, string>)[n] ?? "वी"}`;
  const tens = n % 100;
  const suffix = tens >= 11 && tens <= 13 ? "th" : (["th", "st", "nd", "rd"][n % 10] ?? "th");
  return `${n}${suffix}`;
}

/**
 * "4th house" / "4थे स्थान": a house counted from the Lagna. Marathi uses the neuter ordinal of
 * स्थान: 1ले, 2रे, 3रे, 4थे, then वे (for review by the primary user).
 */
export function formatHouse(n: number, lang: Language): string {
  if (lang === "mr")
    return `${n}${({ 1: "ले", 2: "रे", 3: "रे", 4: "थे" } as Record<number, string>)[n] ?? "वे"} स्थान`;
  return `${formatOrdinal(n, "en")} house`;
}

/** Signed `±D° MM'` for an angle difference in degrees. */
export function formatSignedDegreeMinute(value: number): string {
  return `${value < 0 ? "−" : "+"}${formatDegreeMinute(Math.abs(value))}`;
}

/** Signed difference a − b of two longitudes, wrapped to (−180°, 180°]. */
export function angleDiffDeg(aDeg: number, bDeg: number): number {
  return ((((aDeg - bDeg) % 360) + 540) % 360) - 180;
}

/** Kalams in the order they happen in the day, none given precedence. */
export function kalamsByTime<T extends { start: string }>(kalams: readonly T[]): T[] {
  return [...kalams].sort((a, b) => Date.parse(a.start) - Date.parse(b.start));
}

/**
 * Format an ISO instant string as a concise readable timestamp with offset (for Calculation record).
 */
export function formatRecordTimestamp(iso: string): string {
  if (iso.length < 19) return iso;
  const date = iso.slice(0, 10);
  // Keep fractional seconds with the time, so "07.066Z" stays "07.066 Z".
  const match = /^(\d{2}:\d{2}:\d{2}(?:\.\d+)?)(.*)$/.exec(iso.slice(11));
  if (!match) return iso;
  const time = match[1] ?? "";
  const offset = match[2] ?? "";
  return `${date} ${time}${offset ? ` ${offset}` : ""}`;
}

/**
 * Check whether an instant falls inside a half-open [start, end) span.
 * Pure timestamp comparison (no astronomical calculation).
 */
export function isInstantInSpan(targetIso: string, startIso: string, endIso: string): boolean {
  const target = Date.parse(targetIso);
  const start = Date.parse(startIso);
  const end = Date.parse(endIso);
  if (Number.isNaN(target) || Number.isNaN(start) || Number.isNaN(end)) {
    return false;
  }
  return start <= target && target < end;
}

/** Index of the span containing `targetIso`, or -1. */
export function activeSpanIndex(spans: Array<{ start: string; end: string }>, targetIso: string): number {
  return spans.findIndex((s) => isInstantInSpan(targetIso, s.start, s.end));
}

/**
 * Compute span duration in rounded minutes for display clarity.
 */
export function getSpanDurationMinutes(startIso: string, endIso: string): number {
  const diff = Date.parse(endIso) - Date.parse(startIso);
  if (Number.isNaN(diff) || diff <= 0) return 0;
  return Math.round(diff / 60000);
}

/**
 * Format latitude/longitude neatly with hemisphere suffixes.
 */
export function formatCoords(lat: number, lon: number): string {
  const latStr = `${Math.abs(lat).toFixed(3)}° ${lat >= 0 ? "N" : "S"}`;
  const lonStr = `${Math.abs(lon).toFixed(3)}° ${lon >= 0 ? "E" : "W"}`;
  return `${latStr}, ${lonStr}`;
}

/**
 * Pure timestamp math helpers (no astronomy) for the interactive day scrubber
 * and proportional dial/band plots.
 */
export function getMinutesBetween(startIso: string, endIso: string): number {
  const diff = Date.parse(endIso) - Date.parse(startIso);
  if (Number.isNaN(diff) || diff <= 0) return 0;
  return diff / 60000;
}

export function getSpanFraction(targetIso: string, startIso: string, endIso: string): number {
  const total = Date.parse(endIso) - Date.parse(startIso);
  if (Number.isNaN(total) || total <= 0) return 0;
  const elapsed = Date.parse(targetIso) - Date.parse(startIso);
  return Math.max(0, Math.min(1, elapsed / total));
}

/**
 * Format duration minutes cleanly as "1h 52m" or "54m".
 */
export function formatDuration(minutes: number): string {
  const m = Math.max(0, Math.round(minutes));
  const hrs = Math.floor(m / 60);
  const rem = m % 60;
  if (hrs <= 0) return `${rem}m`;
  if (rem === 0) return `${hrs}h`;
  return `${hrs}h ${rem}m`;
}

/**
 * Signed exact difference between two ISO instants (b - a), formatted as "-4m 23s" or "+0m".
 */
export function formatInstantDelta(aIso: string | null, bIso: string | null): string {
  if (!aIso || !bIso) return "—";
  const diffSec = Math.round((Date.parse(bIso) - Date.parse(aIso)) / 1000);
  if (diffSec === 0) return "0m";
  const sign = diffSec > 0 ? "+" : "−";
  const abs = Math.abs(diffSec);
  const mins = Math.floor(abs / 60);
  const secs = abs % 60;
  return secs > 0 ? `${sign}${mins}m ${secs}s` : `${sign}${mins}m`;
}
